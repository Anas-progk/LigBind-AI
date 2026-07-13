# 🧬 LigBind AI

### AI-Powered Drug Discovery Platform

Predict molecular properties, perform molecular docking, and accelerate drug discovery using Artificial Intelligence.

> **Current Version:** QSAR + Molecular Docking
>
> **Future Vision:** Graph Neural Networks • Diffusion Models • Protein Language Models • AI Drug Design

---


![Python](https://img.shields.io/badge/Python-3.10-blue)

![FastAPI](https://img.shields.io/badge/FastAPI-Backend-green)

![React](https://img.shields.io/badge/React-Frontend-61DAFB)

![RDKit](https://img.shields.io/badge/RDKit-Chemoinformatics-orange)

![License](https://img.shields.io/badge/License-MIT-yellow)

![Status](https://img.shields.io/badge/Status-Active-success)

---
## Overview

LigBind AI is an AI-powered drug discovery platform that combines machine learning, chemoinformatics, and molecular docking into a unified web application.

The platform enables researchers and students to predict molecular properties, estimate protein-ligand binding affinity, and explore computational drug discovery through an intuitive interface.

While the current version focuses on QSAR modeling and molecular docking, the long-term vision is to transform LigBind AI into a complete AI-assisted drug discovery platform powered by Graph Neural Networks, Diffusion Models, Protein Language Models, and Large Language Models.
---

---
## Demo

🚧 Screenshots coming soon.
---

## ✨ Features

- 🔬 Predict LogP
- 🧪 Predict pIC50
- ⚛️ Molecular docking using AutoDock Vina
- 🧬 Protein selection (Thrombin, Kinase, Protease)
- 📊 Docking score visualization
- 👤 User authentication
- 🎨 Modern React-based interface
- ⚡ FastAPI backend

### Planned

- 🚧 Graph Neural Networks
- 🚧 ADMET Prediction
- 🚧 Diffusion Models
- 🚧 Deep Docking
- 🚧 Protein Language Models
- 🚧 Molecule Generation
- 🚧 AI Research Assistant
---
                User
                  │
                  ▼
          React Frontend
                  │
                  ▼
          FastAPI Backend
                  │
      ┌───────────┼───────────┐
      ▼           ▼           ▼
 LogP Model   pIC50 Model   Docking
      │           │           │
      └───────────┼───────────┘
                  ▼
          Prediction Results
---

## 🛠️ Tech Stack

### Frontend
- React
- Vite
- Bootstrap
- Axios

### Backend

- FastAPI
- Python

### Machine Learning

- RDKit
- Scikit-Learn
- NumPy
- Pandas

### Docking

- AutoDock Vina
- Meeko

### Database

- MongoDB

---
## 🚀Installation

Detailed setup instructions are available in

SETUP.md
---

## 📂 Project Structure

```
backend/
frontend/
README.md
README_SETUP.md
```

---
SMILES

↓

RDKit

↓

Morgan Fingerprint

↓

Random Forest

↓

LogP / pIC50

↓

AutoDock Vina

↓

Binding Affinity
---
## Research Roadmap

### Version 2

- Graph Neural Networks
- ADMET Prediction

### Version 3

- Diffusion Models
- Deep Docking

### Version 4

- Protein Language Models

### Version 5

- AI-assisted Drug Design Platform
---
## Contributing

Contributions are welcome.

Please read

CONTRIBUTING.md

before opening a Pull Request.
---
## License

Distributed under the MIT License.
---
## Screenshots

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Docking

![Docking](docs/screenshots/docking.png)
---
## ⚠️ Large Files

The following files are intentionally excluded from this repository because they exceed GitHub's file size limit:

- Trained Random Forest models (`*.pkl`)
- ZIP backups
- Generated docking files

These files should be placed in their respective directories before running the project.

---

## 👨‍💻 Author

**Anas**

Engineering Student | AI & Full-Stack Developer