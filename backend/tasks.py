from celery_app import celery_app
import smtplib
from email.message import EmailMessage
import os
import sys
import json
import numpy as np
import joblib
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
from datetime import datetime
from rdkit import Chem
from rdkit.Chem import AllChem, Descriptors

try:
    from ml_engine.docking_utils import get_binding_affinities, dock_with_structures
except ImportError:
    sys.path.append(os.path.join(os.path.dirname(__file__), "ml_engine"))
    from ml_engine.docking_utils import get_binding_affinities, dock_with_structures

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
mongo_client = AsyncIOMotorClient(MONGO_URI)
db = mongo_client['auth_db']

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ML_ENGINE_DIR = os.path.join(BASE_DIR, "ml_engine")

try:
    model_pic50 = joblib.load(os.path.join(ML_ENGINE_DIR, "Fast_RF_pIC50_Model.pkl"))
    model_logP = joblib.load(os.path.join(ML_ENGINE_DIR, "Fast_RF_LogP_Model.pkl"))

    with open(os.path.join(ML_ENGINE_DIR, "feature_config.json")) as f:
        config = json.load(f)
    RADIUS = config["radius"]
    N_BITS = config["nBits"]
    print("[Celery] ML Models loaded successfully.")
except Exception as e:
    print(f"[Celery] Error loading models: {e}")
    model_pic50 = None
    model_logP = None
    RADIUS = 2
    N_BITS = 2048


def calc_descriptors_pic50(mol):
    return np.array([
        Descriptors.MolWt(mol),
        Descriptors.TPSA(mol),
        Descriptors.NumHDonors(mol),
        Descriptors.NumHAcceptors(mol),
        Descriptors.NumHeteroatoms(mol),
        Descriptors.NumRotatableBonds(mol),
        Descriptors.RingCount(mol),
        Descriptors.FractionCSP3(mol),
        Descriptors.HeavyAtomCount(mol),
        Descriptors.NumAromaticRings(mol),
        Descriptors.NumAliphaticRings(mol),
        Descriptors.NumAromaticHeterocycles(mol),
        Descriptors.NumSaturatedRings(mol),
        Descriptors.NumValenceElectrons(mol),
        Descriptors.LabuteASA(mol),
        Descriptors.PEOE_VSA1(mol),
        Descriptors.PEOE_VSA2(mol),
        Descriptors.PEOE_VSA3(mol),
        Descriptors.SMR_VSA1(mol),
        Descriptors.SMR_VSA2(mol),
        Descriptors.SlogP_VSA1(mol),
        Descriptors.SlogP_VSA2(mol),
    ], dtype=float)


def calc_descriptors_logp(mol):
    return np.array([
        Descriptors.MolWt(mol),
        Descriptors.TPSA(mol),
        Descriptors.NumHDonors(mol),
        Descriptors.NumHAcceptors(mol),
        Descriptors.NumHeteroatoms(mol),
        Descriptors.NumRotatableBonds(mol),
        Descriptors.RingCount(mol),
        Descriptors.FractionCSP3(mol),
        Descriptors.HeavyAtomCount(mol),
        Descriptors.FractionCSP3(mol),
        Descriptors.NumAromaticRings(mol),
        Descriptors.NumAliphaticRings(mol),
        Descriptors.NumAromaticHeterocycles(mol),
        Descriptors.NumSaturatedRings(mol),
        Descriptors.NumValenceElectrons(mol),
        Descriptors.LabuteASA(mol),
        Descriptors.PEOE_VSA1(mol),
        Descriptors.PEOE_VSA2(mol),
        Descriptors.SMR_VSA1(mol),
        Descriptors.SMR_VSA2(mol),
        Descriptors.SlogP_VSA1(mol),
        Descriptors.SlogP_VSA2(mol),
    ], dtype=float)


def smiles_to_features_pic50(mol):
    fp = AllChem.GetMorganFingerprintAsBitVect(mol, RADIUS, nBits=N_BITS)
    fp_arr = np.array(fp, dtype=np.int8)
    desc_arr = calc_descriptors_pic50(mol)
    return np.concatenate([fp_arr, desc_arr]).reshape(1, -1)


def smiles_to_features_logp(mol):
    fp = AllChem.GetMorganFingerprintAsBitVect(mol, RADIUS, nBits=N_BITS)
    fp_arr = np.array(fp, dtype=np.int8)
    desc_arr = calc_descriptors_logp(mol)
    return np.concatenate([fp_arr, desc_arr]).reshape(1, -1)



def send_otp_via_smtp(to_email: str, otp: str, subject: str = "Your OTP"):
    smtp_host = os.getenv('SMTP_HOST')
    smtp_port = int(os.getenv('SMTP_PORT', 587))
    smtp_user = os.getenv('SMTP_USER')
    smtp_password = os.getenv('SMTP_PASSWORD')

    if not all([smtp_host, smtp_port, smtp_user, smtp_password]):
        raise ValueError("SMTP configuration is incomplete in environment variables.")

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = smtp_user
    msg["To"] = to_email
    msg.set_content(f"Your OTP is: {otp}\nThis OTP is valid for 5 minutes.")

    with smtplib.SMTP(smtp_host, smtp_port) as server:
        server.starttls()
        server.login(smtp_user, smtp_password)
        server.send_message(msg)

    return True


@celery_app.task(name='tasks.send_otp_email')
def send_otp_email(to_email: str, otp: str, subject: str = "Your OTP"):
    send_otp_via_smtp(to_email, otp, subject)

    entry = {"email": to_email, "otp": otp, "sent_at": datetime.utcnow().isoformat()}
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

    async def save():
        await db['celery_sent_otps'].insert_one(entry)

    loop.run_until_complete(save())
    return True


@celery_app.task(name='tasks.predict_ml_properties')
def predict_ml_properties(smiles: str):
    if not model_logP or not model_pic50:
        raise RuntimeError("ML Models not loaded in Celery worker.")

    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        raise ValueError("Invalid SMILES string")

    features_p = smiles_to_features_pic50(mol)
    features_l = smiles_to_features_logp(mol)

    logP_pred = float(model_logP.predict(features_l)[0])
    pic50_pred = float(model_pic50.predict(features_p)[0])

    return logP_pred, pic50_pred


@celery_app.task(name='tasks.run_docking')
def run_docking(smiles: str, with_structures: bool = False, protein: str | None = None):
    if with_structures:
        return dock_with_structures(smiles, protein)
    return get_binding_affinities(smiles, protein)
