import os
import subprocess
import uuid
import shutil

from rdkit import Chem
from rdkit.Chem import AllChem
from meeko import MoleculePreparation

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMP_ROOT = os.path.join(BASE_DIR, "temp")
os.makedirs(TEMP_ROOT, exist_ok=True)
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


def make_work_dir(prefix: str):
    path = os.path.join(TEMP_ROOT, f"{prefix}_{uuid.uuid4().hex}")
    os.makedirs(path, exist_ok=False)
    return path


def selected_receptors(protein: str | None = None):
    if protein is None:
        return RECEPTORS.items()
    if protein not in RECEPTORS:
        valid = ", ".join(RECEPTORS.keys())
        raise ValueError(f"Unknown protein '{protein}'. Expected one of: {valid}")
    return [(protein, RECEPTORS[protein])]


def smiles_to_pdbqt_meeko(smiles: str, pdbqt_path: str) -> bool:
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        raise ValueError("Invalid SMILES")

    mol = Chem.AddHs(mol)
    params = AllChem.ETKDGv3()
    if AllChem.EmbedMolecule(mol, params) != 0:
        raise RuntimeError("RDKit failed to generate a 3D ligand conformation")

    try:
        AllChem.UFFOptimizeMolecule(mol)
    except Exception as exc:
        print(f"[WARN] UFF optimization failed: {exc}")

    if not hasattr(mol, "HasQuery"):
        mol.HasQuery = lambda: False

    prep = MoleculePreparation()
    prep.prepare(mol)
    pdbqt_string = prep.write_pdbqt_string()

    with open(pdbqt_path, "w", encoding="utf-8") as f:
        f.write(pdbqt_string)

    return True


def parse_vina_affinity(stdout: str):
    for line in stdout.splitlines():
        line = line.strip()
        if line.startswith("1 "):
            return float(line.split()[1])
    return None


def run_vina(receptor_pdbqt, ligand_pdbqt, center, size, out_dir, tag):
    if not os.path.exists(VINA_EXE):
        raise FileNotFoundError(f"Vina executable not found: {VINA_EXE}")
    if not os.path.exists(receptor_pdbqt):
        raise FileNotFoundError(f"Receptor PDBQT not found: {receptor_pdbqt}")
    if not os.path.exists(ligand_pdbqt):
        raise FileNotFoundError(f"Ligand PDBQT not found: {ligand_pdbqt}")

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

    print(f"[Vina] Running {tag}: {' '.join(cmd)}")
    result = subprocess.run(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        timeout=180,
    )

    print("[Vina STDOUT]:")
    print(result.stdout)
    print("[Vina STDERR]:")
    print(result.stderr)

    if result.returncode != 0:
        raise RuntimeError(f"Vina failed for {tag}: {result.stderr or result.stdout}")

    affinity = parse_vina_affinity(result.stdout)
    if affinity is None:
        raise RuntimeError(f"Vina completed for {tag}, but no affinity score was found in stdout")

    return affinity, out_pdbqt


def get_binding_affinities(smiles: str, protein: str | None = None) -> dict:
    tmp = make_work_dir("dock")
    try:
        ligand_path = os.path.join(tmp, "ligand.pdbqt")
        smiles_to_pdbqt_meeko(smiles, ligand_path)

        results = {}
        for name, info in selected_receptors(protein):
            affinity, _ = run_vina(
                receptor_pdbqt=info["pdbqt"],
                ligand_pdbqt=ligand_path,
                center=info["center"],
                size=info["size"],
                out_dir=tmp,
                tag=name,
            )
            results[name] = affinity

        return results
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def dock_with_structures(smiles: str, protein: str | None = None):
    tmp = make_work_dir("dock_struct")
    try:
        ligand_path = os.path.join(tmp, "ligand.pdbqt")
        smiles_to_pdbqt_meeko(smiles, ligand_path)

        results = {}
        for name, info in selected_receptors(protein):
            affinity, out_pdbqt = run_vina(
                receptor_pdbqt=info["pdbqt"],
                ligand_pdbqt=ligand_path,
                center=info["center"],
                size=info["size"],
                out_dir=tmp,
                tag=name,
            )

            pdb_file = os.path.join(BASE_DIR, "proteins", f"{name}.pdb")
            receptor_text = ""
            if os.path.exists(pdb_file):
                with open(pdb_file, encoding="utf-8") as f:
                    receptor_text = f.read()

            docked_ligand_text = ""
            if os.path.exists(out_pdbqt):
                with open(out_pdbqt, encoding="utf-8") as f:
                    docked_ligand_text = f.read()

            results[name] = {
                "smiles": smiles,
                "protein": name,
                "affinity": affinity,
                "receptor_pdb": receptor_text,
                "ligand_pdbqt": docked_ligand_text,
            }

        return results
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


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
        except Exception:
            pass

        Chem.MolToPDBFile(mol, out_path)
        return True
    except Exception as e:
        print("[ERROR] Failed to save ligand PDB:", e)
        return False
