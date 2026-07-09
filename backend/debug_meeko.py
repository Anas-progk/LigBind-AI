import sys
import os
from rdkit import Chem
from rdkit.Chem import AllChem
from meeko import MoleculePreparation
import traceback

smiles = "CC(=O)OC1=CC=CC=C1C(=O)O"

try:
    print("1. Creating Mol from SMILES...")
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        print("Failed to create mol")
        sys.exit(1)

    print("2. Adding Hs...")
    mol = Chem.AddHs(mol)

    print("3. Embedding...")
    params = AllChem.ETKDGv3()
    AllChem.EmbedMolecule(mol, params)

    print("4. Running Meeko preparation...")
    prep = MoleculePreparation()
    prep.prepare(mol)
    print("5. Writing PDBQT...")
    pdbqt_string = prep.write_pdbqt_string()
    print("Success!")
    print(pdbqt_string[:100])

except Exception:
    traceback.print_exc()
