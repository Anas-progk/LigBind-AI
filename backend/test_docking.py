import sys
import os

# Add current directory to sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from ml_engine.docking_utils import get_binding_affinities

smiles = "CC(=O)OC1=CC=CC=C1C(=O)O" # Aspirin
print(f"Testing docking for SMILES: {smiles}")

try:
    results = get_binding_affinities(smiles)
    print("Results:", results)
except Exception as e:
    print("Docking failed with error:", e)
    import traceback
    traceback.print_exc()
