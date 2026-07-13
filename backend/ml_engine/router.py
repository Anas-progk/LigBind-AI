from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import numpy as np
import json
import os
import sys
import traceback
from datetime import datetime
from fastapi.responses import FileResponse
import hashlib
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.pagesizes import letter
from rdkit import Chem
from .docking_utils import smiles_to_pdb_file, dock_with_structures

# Add parent directory to sys.path to import tasks
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
if parent_dir not in sys.path:
    sys.path.append(parent_dir)

from db import db
from redis_client import redis_client
from tasks import predict_ml_properties, run_docking

# ============================================
# Create directory for saved ligands
# ============================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SAVE_DIR = os.path.join(BASE_DIR, "saved_ligands")
os.makedirs(SAVE_DIR, exist_ok=True)

# ============================================
# APIRouter
# ============================================
router = APIRouter()

# ============================================
# Request Models
# ============================================
class SMILESRequest(BaseModel):
    smiles: str

class DockingRequest(BaseModel):
    smiles: str
    protein: str  # "thrombin", "kinase", "protease"

# ============================================
# Summary Generator
# ============================================
def generate_summary(logP_pred, pic50_pred, affinities):
    lines = []

    # Hydrophobicity
    if logP_pred < 1:
        lines.append("• Molecule is hydrophilic (LogP < 1).")
    elif 1 <= logP_pred <= 3:
        lines.append("• Molecule has balanced hydrophilicity (1 < LogP < 3).")
    else:
        lines.append("• Molecule is hydrophobic (LogP > 3).")

    # Potency
    if pic50_pred >= 7:
        lines.append("• Strong predicted potency (pIC50 ≥ 7).")
    elif pic50_pred >= 5:
        lines.append("• Moderate predicted potency (5 ≤ pIC50 < 7).")
    else:
        lines.append("• Weak predicted potency (pIC50 < 5).")

    # Docking interpretation
    if not isinstance(affinities, dict) or "error" in affinities:
        err_msg = affinities.get("error") if isinstance(affinities, dict) else "unknown docking error"
        lines.append(f"• Docking failed: {err_msg}.")
        return "\n".join(lines)

    if len(affinities) == 0:
        lines.append("• Docking produced no affinity scores.")
        return "\n".join(lines)

    best_target = min(
        affinities,
        key=lambda x: affinities[x] if affinities[x] is not None else 999
    )
    best_aff = affinities[best_target]

    if best_aff is not None:
        lines.append(f"• Best docking affinity with **{best_target}** ({best_aff} kcal/mol).")
    else:
        lines.append("• Docking failed to generate valid affinity scores.")

    return "\n".join(lines)

# ============================================
# Connect to Celery for Predictions
# ============================================

def predict_logp_and_pic50(smiles: str):
    task = predict_ml_properties.delay(smiles)
    try:
        logP_pred, pic50_pred = task.get(timeout=10)
        return logP_pred, pic50_pred
    except Exception as celery_error:
        try:
            return predict_ml_properties.run(smiles)
        except Exception as direct_error:
            raise HTTPException(
                status_code=500,
                detail=f"Prediction failed. Celery: {celery_error}; direct fallback: {direct_error}"
            )

# ============================================
# ROUTES
# ============================================

@router.post("/predict")
async def predict(req: SMILESRequest):
    try:
        # 1) Predict logP & pIC50 via Celery
        logP_pred, pic50_pred = predict_logp_and_pic50(req.smiles)

        # 2) Docking affinities via Celery
        try:
            task = run_docking.delay(req.smiles, with_structures=False)
            affinities = task.get(timeout=60) # Docking can be slow
        except Exception as e:
            affinities = {"error": f"Docking pipeline crashed: {e}"}

        # 3) Summary
        summary = generate_summary(logP_pred, pic50_pred, affinities)

        # 4) Persist to MongoDB and Redis
        prediction_data = {
            "smiles": req.smiles,
            "logp": logP_pred,
            "pic50": pic50_pred,
            "binding_affinity": affinities,
            "summary": summary,
            "timestamp": datetime.utcnow().isoformat()
        }

        # Save to MongoDB
        await db['predictions'].insert_one(prediction_data)

        # Prepare for Redis (convert ObjectId to str)
        prediction_data['_id'] = str(prediction_data['_id'])

        # Save to Redis (cache) - expire after 1 hour (3600 seconds)
        await redis_client.setex(
            f"prediction:{req.smiles}",
            3600,
            json.dumps(prediction_data)
        )

        return {
            "smiles": req.smiles,
            "predictions": {
                "logP": logP_pred,
                "pIC50": pic50_pred
            },
            "binding_affinity": affinities,
            "summary": summary
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/api/logp")
async def api_logp(req: SMILESRequest):
    logP_pred, pic50_pred = predict_logp_and_pic50(req.smiles)
    
    prediction_data = {
        "smiles": req.smiles,
        "logp": logP_pred,
        "pic50": pic50_pred,
        "timestamp": datetime.utcnow().isoformat()
    }
    
    await db['predictions'].insert_one(prediction_data.copy())
    await redis_client.setex(
        f"prediction:{req.smiles}",
        3600,
        json.dumps(prediction_data, default=str)
    )
    
    return {"logP": logP_pred}

@router.post("/api/pic50")
async def api_pic50(req: SMILESRequest):
    logP_pred, pic50_pred = predict_logp_and_pic50(req.smiles)
    
    prediction_data = {
        "smiles": req.smiles,
        "logp": logP_pred,
        "pic50": pic50_pred,
        "timestamp": datetime.utcnow().isoformat()
    }
    
    await db['predictions'].insert_one(prediction_data.copy())
    await redis_client.setex(
        f"prediction:{req.smiles}",
        3600,
        json.dumps(prediction_data, default=str)
    )
    
    return {"pIC50": pic50_pred}

@router.post("/api/docking")
async def api_docking(req: DockingRequest):
    try:
        smiles = req.smiles.strip()
        protein = req.protein.strip().lower()

        docking_data = dock_with_structures(smiles, protein=protein)
        selected = docking_data.get(protein)
        if not selected or selected.get("affinity") is None:
            raise RuntimeError(f"Docking produced no affinity for {protein}")

        logP_pred, pic50_pred = predict_logp_and_pic50(smiles)
        selected["logP"] = logP_pred
        selected["pIC50"] = pic50_pred

        prediction_data = {
            "smiles": smiles,
            "protein": protein,
            "logp": logP_pred,
            "pic50": pic50_pred,
            "docking_data": docking_data,
            "binding_affinity": {protein: selected["affinity"]},
            "timestamp": datetime.utcnow().isoformat()
        }

        try:
            await db['predictions'].insert_one(prediction_data.copy())
            await redis_client.setex(
                f"prediction:{smiles}:{protein}",
                3600,
                json.dumps(prediction_data, default=str)
            )
        except Exception as persist_error:
            print(f"[Docking] persistence failed, returning live docking result anyway: {persist_error}")

        print(f"[Docking] completed smiles={smiles} protein={protein} affinity={selected['affinity']}")
        return docking_data
    except Exception as e:
        print("DOCKING CRASHED:")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/api/save_ligand_pdb")
def api_save_ligand_pdb(req: SMILESRequest):
    smiles = req.smiles.strip()
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        raise HTTPException(status_code=400, detail="Invalid SMILES")
    fname = hashlib.sha256(smiles.encode()).hexdigest()[:16] + ".pdb"
    out_path = os.path.join(SAVE_DIR, fname)
    success = smiles_to_pdb_file(smiles, out_path)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to generate PDB")
    return {"message": "Saved", "path": out_path, "file": fname}

@router.post("/api/docking_report")
def api_docking_report(data: dict):
    # Legacy report generation (fast, no need for Celery)
    smiles = data.get("smiles")
    protein = data.get("protein")
    affinity = data.get("affinity")
    summary = data.get("summary")
    image_data = data.get("image")

    if not smiles or not protein:
        raise HTTPException(status_code=400, detail="Missing fields")

    REPORTS_DIR = os.path.join(BASE_DIR, "reports")
    os.makedirs(REPORTS_DIR, exist_ok=True)
    filename = f"docking_report_{protein}.pdf"
    filepath = os.path.join(REPORTS_DIR, filename)

    styles = getSampleStyleSheet()
    doc = SimpleDocTemplate(filepath, pagesize=letter)
    content = []

    content.append(Paragraph("<b>LigBind Docking Report</b>", styles["Title"]))
    content.append(Spacer(1, 12))
    content.append(Paragraph(f"<b>SMILES:</b> {smiles}", styles["Normal"]))
    content.append(Paragraph(f"<b>Protein:</b> {protein}", styles["Normal"]))
    content.append(Paragraph(f"<b>Affinity:</b> {affinity} kcal/mol", styles["Normal"]))
    content.append(Spacer(1, 12))

    if image_data:
        try:
            import base64
            from reportlab.platypus import Image as ReportLabImage
            if "," in image_data:
                image_data = image_data.split(",")[1]
            img_bytes = base64.b64decode(image_data)
            temp_img_path = os.path.join(REPORTS_DIR, f"temp_{protein}.png")
            with open(temp_img_path, "wb") as f:
                f.write(img_bytes)
            img = ReportLabImage(temp_img_path, width=400, height=300)
            content.append(img)
            content.append(Spacer(1, 12))
        except Exception as e:
            content.append(Paragraph(f"<i>(Error adding image: {e})</i>", styles["Normal"]))

    content.append(Paragraph("<b>Summary:</b>", styles["Heading2"]))
    content.append(Paragraph(summary.replace("\n", "<br/>"), styles["Normal"]))
    doc.build(content)
    return FileResponse(filepath, filename=filename)

@router.get("/api/download_ligand/{filename}")
def download_ligand(filename: str):
    file_path = os.path.join(SAVE_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path, filename=filename)

@router.get("/api/download_protein/{protein_name}")
def download_protein(protein_name: str):
    protein_map = {
        "thrombin": "thrombin.pdb",
        "kinase": "kinase.pdb",
        "protease": "protease.pdb"
    }
    pdb_file = protein_map.get(protein_name.lower())
    if not pdb_file:
        raise HTTPException(status_code=404, detail="Protein not found")
    proteins_dir = os.path.join(BASE_DIR, "proteins")
    file_path = os.path.join(proteins_dir, pdb_file)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Protein PDB file not found")
    return FileResponse(file_path, filename=pdb_file)
