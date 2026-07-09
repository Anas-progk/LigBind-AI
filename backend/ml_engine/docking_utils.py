# ================================================
# 🚀 DOCKING PIPELINE (RDKit 3D + Meeko + Vina)
# SMILES → 3D Mol → PDBQT (Meeko) → Vina → Affinities
# ================================================

import os
import subprocess
import tempfile
import shutil

from rdkit import Chem
from rdkit.Chem import AllChem
from meeko import MoleculePreparation

# ================================================
# 1) CONFIGURATION
# ================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
VINA_EXE = os.path.join(BASE_DIR, "vina", "vina.exe")

RECEPTORS = {
    "thrombin": {
        "pdbqt": os.path.join(BASE_DIR, "proteins", "thrombin.pdbqt"),
        "center": [12.7975, -0.5803, 19.3100],
        "size": [55.58, 54.04, 66.90],
    },
    "kinase": {
        "pdbqt": os.path.join(BASE_DIR, "proteins", "kinase.pdbqt"),
        "center": [23.2714, 9.8222, 59.3426],
        "size": [97.20, 70.89, 56.38],
    },
    "protease": {
        "pdbqt": os.path.join(BASE_DIR, "proteins", "protease.pdbqt"),
        "center": [-11.7030, 20.1888, 28.0211],
        "size": [47.60, 44.92, 59.24],
    },
}

# ================================================
# 2) SMILES → 3D RDKit Mol → PDBQT (Meeko)
# ================================================

def smiles_to_pdbqt_meeko(smiles: str, pdbqt_path: str) -> bool:
    try:
        mol = Chem.MolFromSmiles(smiles)
        if mol is None:
            print("[ERROR] Invalid SMILES")
            return False

        mol = Chem.AddHs(mol)

        params = AllChem.ETKDGv3()
        if AllChem.EmbedMolecule(mol, params) != 0:
            print("[ERROR] Embedding 3D failed")
            return False

        try:
            AllChem.UFFOptimizeMolecule(mol)
        except:
            print("[WARN] UFF optimization failed")

        prep = MoleculePreparation()
        prep.prepare(mol)
        pdbqt_string = prep.write_pdbqt_string()

        with open(pdbqt_path, "w") as f:
            f.write(pdbqt_string)

        return True

    except Exception as e:
        print("[ERROR] Meeko failed:", e)
        return False

# ================================================
# 3) RUN AUTODOCK VINA AND PARSE AFFINITY
# ================================================

def run_vina(receptor_pdbqt, ligand_pdbqt, center, size, out_dir, tag):
    out_pdbqt = os.path.join(out_dir, f"out_{tag}.pdbqt")

    cx, cy, cz = center
    sx, sy, sz = size

    cmd = [
        VINA_EXE,
        "--receptor", receptor_pdbqt,
        "--ligand", ligand_pdbqt,
        "--center_x", str(cx),
        "--center_y", str(cy),
        "--center_z", str(cz),
        "--size_x", str(sx),
        "--size_y", str(sy),
        "--size_z", str(sz),
        "--out", out_pdbqt,
    ]

    print("\n[DEBUG] Vina command:")
    print(" ".join(cmd), "\n")

    result = subprocess.run(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True
    )

    print("[Vina STDOUT]:")
    print(result.stdout)
    print("[Vina STDERR]:")
    print(result.stderr)

    if result.returncode != 0:
        print("[ERROR] Vina failed:", tag)
        return None

    # parse affinity
    for line in result.stdout.splitlines():
        line = line.strip()
        if line.startswith("1 "):
            try:
                return float(line.split()[1])
            except:
                return None

    return None

# ================================================
# 4) GET BINDING AFFINITIES (NO STRUCTURES)
# ================================================

def get_binding_affinities(smiles: str) -> dict:
    tmp = tempfile.mkdtemp(prefix="dock_")
    try:
        ligand_path = os.path.join(tmp, "ligand.pdbqt")

        if not smiles_to_pdbqt_meeko(smiles, ligand_path):
            return {"error": "Failed to generate ligand PDBQT"}

        results = {}
        for name, info in RECEPTORS.items():
            print(f"[DEBUG] Running {name}")

            aff = run_vina(
                receptor_pdbqt=info["pdbqt"],
                ligand_pdbqt=ligand_path,
                center=info["center"],
                size=info["size"],
                out_dir=tmp,
                tag=name,
            )
            results[name] = aff

        return results
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

# ================================================
# 5) DOCK WITH STRUCTURES (FIXED VERSION)
# ================================================

def dock_with_structures(smiles: str):
    tmp = tempfile.mkdtemp(prefix="dock_struct_")

    try:
        ligand_path = os.path.join(tmp, "ligand.pdbqt")

        if not smiles_to_pdbqt_meeko(smiles, ligand_path):
            return {"error": "Failed to generate ligand PDBQT"}

        results = {}

        for name, info in RECEPTORS.items():
            print(f"\n[DEBUG] Docking for {name}")

            out_pdbqt = os.path.join(tmp, f"out_{name}.pdbqt")

            affinity = run_vina(
                receptor_pdbqt=info["pdbqt"],
                ligand_pdbqt=ligand_path,
                center=info["center"],
                size=info["size"],
                out_dir=tmp,
                tag=name,
            )

            # receptor PDB (visualization)
            pdb_file = os.path.join(BASE_DIR, "proteins", f"{name}.pdb")
            if os.path.exists(pdb_file):
                with open(pdb_file) as f:
                    receptor_text = f.read()
            else:
                print("[WARN] Missing PDB for", name)
                receptor_text = ""

            # docked ligand PDBQT
            docked_ligand_text = ""
            if os.path.exists(out_pdbqt):
                with open(out_pdbqt) as f:
                    docked_ligand_text = f.read()

            results[name] = {
                "affinity": affinity,
                "receptor_pdb": receptor_text,
                "ligand_pdbqt": docked_ligand_text,
            }

        return results

    finally:
        shutil.rmtree(tmp, ignore_errors=True)


# ================================================
#  SAVE LIGAND AS PDB (RDKit 3D + UFF)
# ================================================
from rdkit.Chem import AllChem

def smiles_to_pdb_file(smiles: str, out_path: str) -> bool:
    try:
        mol = Chem.MolFromSmiles(smiles)
        if mol is None:
            return False

        mol = Chem.AddHs(mol)
        params = AllChem.ETKDGv3()

        if AllChem.EmbedMolecule(mol, params) != 0:
            return False

        try:
            AllChem.UFFOptimizeMolecule(mol)
        except:
            pass

        Chem.MolToPDBFile(mol, out_path)
        return True

    except Exception as e:
        print("[ERROR] Failed to save ligand PDB:", e)
        return False

