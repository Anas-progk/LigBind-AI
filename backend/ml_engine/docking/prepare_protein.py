import os
import subprocess

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMP_DIR = os.path.join(BASE_DIR, "..", "temp")

# Path to MGLTools prepare_receptor4.py
PREP_RECEPTOR = r"C:\Program Files (x86)\MGLTools\mgltools_x86_64\lib\site-packages\AutoDockTools\Utilities24\prepare_receptor4.py"
# Adjust if your path is different!

def prepare_protein_pdbqt(pdb_path: str, out_path: str):
    """
    Converts a protein PDB → PDBQT using AutoDockTools (prepare_receptor4.py).
    """

    cmd = [
        "python", PREP_RECEPTOR,
        "-r", pdb_path,
        "-o", out_path,
        "-A", "hydrogens"
    ]

    print("[DEBUG] Protein prep command:")
    print(" ".join(cmd))

    result = subprocess.run(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True
    )

    if result.returncode != 0:
        print("[ERROR] prepare_receptor4.py failed")
        print(result.stderr)
        return False

    return True
