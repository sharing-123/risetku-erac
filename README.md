<p align="center"><a href="https://sharing-123.github.io/risetku-erac/"><img src="assets/webgl_hero.webp" width="100%" alt="WebGL model of paracetamol built from 300 spheres"></a></p>
<p align="center"><sub><strong><a href="https://sharing-123.github.io/risetku-erac/">Enter the interactive 3D experience</a></strong> · zoom from the whole body down to a single carbon atom, pull the molecules apart, watch them react, and replay the trial<br>Anatomy: HuBMAP Human Reference Atlas 3D Reference Objects, CC BY 4.0, simplified and recoloured</sub></p>

<p align="center">
  <a href="https://sharing-123.github.io/risetku-erac/"><img src="https://img.shields.io/badge/Live_3D-WebGL_experience-58b4ff?style=for-the-badge&labelColor=0b1220" alt="Live 3D WebGL experience"></a>
  <a href="https://colab.research.google.com/github/sharing-123/risetku-erac/blob/main/erac.ipynb"><img src="https://img.shields.io/badge/Google_Colab-Run_the_notebook-f08a4b?style=for-the-badge&labelColor=0b1220" alt="Google Colab Run the notebook"></a>
  <a href="#participants-and-methods"><img src="https://img.shields.io/badge/Participants-300_women-4ea3e0?style=for-the-badge&labelColor=0b1220" alt="Participants 300 women"></a>
  <a href="#participants-and-methods"><img src="https://img.shields.io/badge/Design-Randomized_trial-4ea3e0?style=for-the-badge&labelColor=0b1220" alt="Design Randomized trial"></a>
  <a href="requirements.txt"><img src="https://img.shields.io/badge/Python-3.12-5b6b86?style=for-the-badge&labelColor=0b1220" alt="Python 3.12"></a>
  <a href="assets/paracetamol.stl"><img src="https://img.shields.io/badge/3D_model-Paracetamol-5b6b86?style=for-the-badge&labelColor=0b1220" alt="3D model Paracetamol"></a>
</p>

<h1 align="center">Paracetamol and Shivering</h1>

<p align="center"><em>Intravenous Paracetamol Before Spinal Anesthesia for Shivering During Cesarean Delivery Within an Enhanced Recovery Pathway: A Randomized Controlled Trial</em></p>

<p align="center">Dewi Yulianti Bisri · Rosyad · Radian Ahmad Halimi · Iwan Fuadi<br>
<sub>Universitas Padjadjaran, Dr. Hasan Sadikin General Hospital and Melinda Mother and Child Hospital, Bandung, Indonesia</sub><br>
<sub>Correspondence <a href="mailto:dewiyulianti@unpad.ac.id">dewiyulianti@unpad.ac.id</a> · <a href="https://orcid.org/0000-0002-7637-9710">ORCID 0000-0002-7637-9710</a></sub></p>

<p align="center">
  <a href="#abstract">Abstract</a> · <a href="#results">Results</a> · <a href="#participants-and-methods">Methods</a> · <a href="#analysis-pipeline">Pipeline</a> · <a href="#reproduce">Reproduce</a> · <a href="#limitations">Limitations</a> · <a href="#references">References</a>
</p>

<p align="center"><img src="results/figures/Graphical_Abstract.png" width="100%" alt="Graphical abstract"></p>
<p align="center"><sub><em>Graphical abstract</em></sub></p>

<p align="center"><img src="assets/divider.svg" width="100%" alt=""></p>

## Abstract

**Background.** Shivering frequently accompanies cesarean delivery under spinal anesthesia and disturbs comfort, monitoring and early contact with the newborn.

**Methods.** A single center randomized trial in Bandung allocated 300 women equally to paracetamol 1 g before spinal anesthesia plus an enhanced recovery pathway, or to the pathway alone. No placebo was used. The primary outcome was Wrench grade 1 or higher up to discharge from the recovery unit.

**Results.** Shivering was recorded in 11 of 150 women (7.3%) with paracetamol and 57 of 149 controls (38.3%), risk ratio 0.19 (95% CI 0.10 to 0.35).

**Conclusions.** Paracetamol was associated with less recorded shivering. Confirmation in a registered, placebo controlled trial is required.

> [!IMPORTANT]
> Results are not yet peer reviewed. The trial was not registered before enrolment, used no placebo, and many vital sign series repeat across participants. They must not guide clinical practice.

<p align="center"><img src="assets/divider.svg" width="100%" alt=""></p>

## Results

<p align="center"><img src="assets/stats.svg" width="100%" alt="300 women, 7.3% against 38.3%, risk ratio 0.19"></p>

<p align="center"><a href="https://sharing-123.github.io/risetku-erac/#lab"><img src="assets/webgl_cohort.webp" width="100%" alt="One sphere per woman, shivering spheres tremble in orange"></a></p>
<p align="center"><sub><em>One sphere per woman. Orange spheres recorded shivering.</em></sub></p>

<p align="center"><a href="https://sharing-123.github.io/risetku-erac/#grades"><img src="assets/webgl_grades.webp" width="100%" alt="Spheres stacked by Wrench grade"></a></p>
<p align="center"><sub><em>The same women stacked by highest Wrench grade.</em></sub></p>

| Outcome | Paracetamol | Control | Risk ratio (95% CI) | Risk difference, points (95% CI) |
|---|---|---|---|---|
| Any shivering | 11/150 (7.3%) | 57/149 (38.3%) | **0.19** (0.10 to 0.35) | 30.9 (21.8 to 39.5) |
| Grade 3 or 4 | 10/150 (6.7%) | 41/149 (27.5%) | 0.24 (0.13 to 0.47) | 20.9 (12.5 to 29.1) |
| Eligibility flags excluded | 10/127 (7.9%) | 49/133 (36.8%) | 0.21 (0.11 to 0.40) | 29.0 (19.2 to 38.1) |

<p align="center"><img src="results/figures/Figure2_grades.png" width="80%" alt="Highest recorded Wrench grade by group"></p>
<p align="center"><sub><em>Highest recorded Wrench grade by group</em></sub></p>

<p align="center"><a href="https://sharing-123.github.io/risetku-erac/#vitals"><img src="assets/webgl_vitals.webp" width="100%" alt="Recorded vital sign trajectories in three dimensions"></a></p>

<p align="center"><img src="results/figures/Figure3_haemodynamics.png" width="80%" alt="Recorded blood pressure and heart rate, shown descriptively"></p>
<p align="center"><sub><em>Recorded blood pressure and heart rate, shown descriptively</em></sub></p>

### Repetition in the vital sign records

| Among 300 women | Systolic | Diastolic | Heart rate |
|---|---|---|---|
| Sharing an identical 20 point series | 186 | 99 | 120 |
| Largest identical group | 13 | 49 | 54 |
| Maximum in 500 autoregressive simulations | 0 | 0 | 0 |

The cause has not been established and no independent source verification has been performed. Details are in [integrity_null_models.csv](results/tables/integrity_null_models.csv).

<p align="center"><img src="assets/divider.svg" width="100%" alt=""></p>

## Participants and methods

| Item | Detail |
|---|---|
| Setting | Melinda Mother and Child Hospital, Bandung, January 2024 to May 2026 |
| Ethics | Approval 104/EXT/DIR/RSIAM/VI/2024, written informed consent |
| Eligibility | Age 18 to 45, ASA I or II, singleton term, elective cesarean under spinal anesthesia |
| Intervention | Paracetamol 1 g in 100 mL over 15 min, started 30 min before spinal anesthesia |
| Comparator | Institutional pathway alone |
| Primary outcome | Wrench grade 1 or higher to discharge from recovery |
| Statistics | Risk ratio, Newcombe risk difference, modified Poisson regression, mixed effects models |

<p align="center"><img src="results/figures/Figure1_flow.png" width="70%" alt="Participant flow"></p>
<p align="center"><sub><em>Participant flow</em></sub></p>

<p align="center"><img src="assets/divider.svg" width="100%" alt=""></p>

## Analysis pipeline

```mermaid
flowchart LR
    A[Spreadsheet] --> B[Name removal]
    B --> C[Cleaning with change log]
    C --> D[Eligibility and integrity screening]
    D --> E[Exploratory analysis]
    E --> F[Primary outcome]
    F --> G[Robustness models]
    G --> H[Figures and tables]
```

## Reproduce

[![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/sharing-123/risetku-erac/blob/main/erac.ipynb)

Choose **Run all** and upload `data parasetamol jurnal.xlsx` when asked. The data file is not distributed here.

```bash
pip install -r requirements.txt
jupyter nbconvert --to notebook --execute --inplace erac.ipynb
python src/build_assets.py
python src/capture_webgl.py
```

| Path | Content |
|---|---|
| [erac.ipynb](erac.ipynb) | Executed notebook from data loading to export |
| [docs/](docs) | Source of the WebGL site in three.js |
| [src/](src) | 3D model builder and WebGL recorder |
| [results/figures/](results/figures) | High resolution figures |
| [results/tables/](results/tables) | Aggregate tables |
| [assets/](assets) | 3D molecule you can rotate on GitHub and animations |

## Limitations

No placebo was given, so observer and performance bias remain possible. The trial was not registered before enrolment and no separate protocol document exists. Recruitment was by total sampling without a documented power calculation. Some women did not meet eligibility criteria. Active warming was not used and temperature was not measured. The repeated vital sign series could not be explained.

## Data and licensing

De-identified data are available from the corresponding author on reasonable request, subject to privacy and ethical restrictions. No reuse licence has been granted.

## References

1. Betran, A.P.; Ye, J.; Moller, A.-B.; Souza, J.P.; Zhang, J. Trends and projections of caesarean section rates: global and regional estimates. *BMJ Glob. Health* **2021**. [doi:10.1136/bmjgh-2021-005671](https://doi.org/10.1136/bmjgh-2021-005671)
2. Angolile, C.M.; Max, B.L.; Mushemba, J.; Mashauri, H.L. Global increased cesarean section rates and public health implications: A call to action. *Health Sci. Rep.* **2023**. [doi:10.1002/hsr2.1274](https://doi.org/10.1002/hsr2.1274)
3. Wyatt, S.; Silitonga, P.I.I.; Febriani, E.; Long, Q. Socioeconomic, geographic and health system factors associated with rising C-section rate in Indonesia: a cross-sectional study using the Indonesian demographic and health surveys from 1998 to 2017. *BMJ Open* **2021**. [doi:10.1136/bmjopen-2020-045592](https://doi.org/10.1136/bmjopen-2020-045592)
4. Na, H.-S. Optimizing maternal recovery: insights into enhanced recovery after Cesarean delivery. *Anesth. Pain Med.* **2025**. [doi:10.17085/apm.25211](https://doi.org/10.17085/apm.25211)
5. Lestari, M.I.; Sari, D.; Chandra, S.; Purwoko, P.; Isngadi, I.; Umar, T.P. Enhanced recovery after cesarean (ERAC) versus conventional care: An expanded systematic review and meta-analysis of 18,368 subjects. *J. Anaesthesiol. Clin. Pharmacol.* **2025**. [doi:10.4103/joacp.joacp_339_23](https://doi.org/10.4103/joacp.joacp_339_23)
6. Lou, J.; Guo, F. The efficacy and safety of enhanced recovery after surgery (ERAS) protocols in cesarean delivery: a meta-analysis of randomized controlled trials. *Arch. Gynecol. Obstet.* **2026**. [doi:10.1007/s00404-026-08392-5](https://doi.org/10.1007/s00404-026-08392-5)
7. de Oliveira, T.T.C.; Tapioca, V.; Pereira, E.; Ferreira, B.; Soares, T.; Amaral, S.; Assis, M.L.; Carvalho, G.; Curi, J.S.; Kumar, K. Enhanced recovery after surgery for cesarean delivery: a systematic review and meta-analysis of randomized trials with trial sequential analysis. *Braz. J. Anesthesiol.* **2026**. [doi:10.1016/j.bjane.2026.844817](https://doi.org/10.1016/j.bjane.2026.844817)
8. Du, W.; Liu, H.; Liu, R.; Xu, C.; Xu, Z.; Liu, Z. Comparison of enhanced recovery after surgery protocol and standard protocol for cesarean delivery: A two-center, double-blind, randomized controlled trial. *Int. J. Surg.* **2026**. [doi:10.1097/JS9.0000000000005105](https://doi.org/10.1097/JS9.0000000000005105)
9. Amsalu, H.; Zemedkun, A.; Regasa, T.; Adamu, Y. Evidence-Based Guideline on Prevention and Management of Shivering After Spinal Anesthesia in Resource-Limited Settings: Review Article. *Int. J. Gen. Med.* **2022**. [doi:10.2147/IJGM.S370439](https://doi.org/10.2147/IJGM.S370439)
10. Feng, G.; Wang, Y.; Feng, J.; Luo, X.; Li, C.; Yao, S. The relationship between core temperature and perioperative shivering during caesarean section under intrathecal anesthesia with bupivacaine and ropivacaine: a randomized controlled study. *J. Anesth.* **2021**. [doi:10.1007/s00540-021-02995-9](https://doi.org/10.1007/s00540-021-02995-9)
11. Rauch, S.; Miller, C.; Bräuer, A.; Wallner, B.; Bock, M.; Paal, P. Perioperative Hypothermia—A Narrative Review. *Int. J. Environ. Res. Public Health* **2021**. [doi:10.3390/ijerph18168749](https://doi.org/10.3390/ijerph18168749)
12. Zhuo, Q.; Xu, J.-B.; Zhang, J.; Ji, B. Effect of active and passive warming on preventing hypothermia and shivering during cesarean delivery: a systematic review and meta-analysis of randomized controlled trials. *BMC Pregnancy Childbirth* **2022**. [doi:10.1186/s12884-022-05054-7](https://doi.org/10.1186/s12884-022-05054-7)
13. Zheng, G.; Zhang, J.; Liu, J.; Chen, C.; Zhang, L.; Cao, F. A meta-analysis of randomized controlled trials: efficiency and safety of ondansetron in preventing post-anesthesia shivering during cesarean section. *Arch. Gynecol. Obstet.* **2022**. [doi:10.1007/s00404-022-06523-2](https://doi.org/10.1007/s00404-022-06523-2)
14. Yang, K.; Liu, Q.; Zhang, L.; Wang, L.; Xiong, F.; Song, J.; Zhou, Q.; Peng, Y. Efficacy and safety of ketamine and esketamine for the prevention of postanesthetic shivering in cesarean delivery: a systematic review and meta-analysis. *Front. Med.* **2026**. [doi:10.3389/fmed.2026.1845684](https://doi.org/10.3389/fmed.2026.1845684)
15. Tu, Q.; Zhou, R.; Wan, Z.; Chen, S.; Yang, Q.; Que, B. Perioperative administration of dexamethasone to prevent postoperative shivering: a systematic review and meta-analysis of randomized controlled trials. *J. Int. Med. Res.* **2023**. [doi:10.1177/03000605231187805](https://doi.org/10.1177/03000605231187805)
16. Afzal, M.; Lee, A.; Asad, M.; Ali, A.; Farrukh, A.M.; Semakieh, B.; Levin-Carrion, Y.; Shah, S.R.; Khan, Q.A. The effect of intrathecal pethidine on post-spinal anesthesia shivering after cesarean section: a systematic review and meta-analysis. *Ann. Med. Surg.* **2024**. [doi:10.1097/ms9.0000000000002354](https://doi.org/10.1097/ms9.0000000000002354)
17. Wan, J.-X.; Li, X.-C.; Zeng, S.-S.; Li, Y.-Q.; Wang, F.-J. Comparison of intravenous butorphanol vs. tramadol for post-spinal anesthesia shivering: a meta-analysis and systematic review. *Front. Med.* **2023**. [doi:10.3389/fmed.2023.1271664](https://doi.org/10.3389/fmed.2023.1271664)
18. Mallet, C.; Desmeules, J.; Pegahi, R.; Eschalier, A. An Updated Review on the Metabolite (AM404)-Mediated Central Mechanism of Action of Paracetamol (Acetaminophen): Experimental Evidence and Potential Clinical Impact. *J. Pain Res.* **2023**. [doi:10.2147/jpr.s393809](https://doi.org/10.2147/jpr.s393809)
19. Esmat, I.M.; Mohamed, M.M.; Abdelaal, W.A.; El-Hariri, H.M.; Ashoor, T.M. Postspinal anesthesia shivering in lower abdominal and lower limb surgeries: a randomized controlled comparison between paracetamol and dexamethasone. *BMC Anesthesiol.* **2021**. [doi:10.1186/s12871-021-01483-7](https://doi.org/10.1186/s12871-021-01483-7)
20. Mohta, M.; Mounika, T.B.; Tyagi, A. Effect of timing of intraoperative administration of paracetamol on postoperative shivering: A randomised double-blind controlled trial. *Indian J. Anaesth.* **2023**. [doi:10.4103/ija.ija_720_23](https://doi.org/10.4103/ija.ija_720_23)
21. Liu, J.; Cao, Q.; Zeng, J.; Liang, X. Efficacy of intravenous acetaminophen on postoperative shivering: A meta-analysis of randomized controlled trials. *Medicine* **2024**. [doi:10.1097/MD.0000000000038710](https://doi.org/10.1097/MD.0000000000038710)
22. Wahdan, A.S.; Loza, G.E.; Alshehri, H.O.; Shedid, A.F.; Salama, A.K.; Wahdan, W.S.; Mohamed, M.M. Paracetamol Versus Ondansetron for Prevention of Postoperative Shivering in Liposuction Surgeries Under Combined General Epidural Anaesthesia: A Randomized Controlled Trial. *Turk. J. Anaesthesiol. Reanim.* **2023**. [doi:10.4274/TJAR.2022.22927](https://doi.org/10.4274/TJAR.2022.22927)
23. Teklewold, M.G.; Muzien, S.J.; Awol, M.A.; Desta, T.D. Effectiveness of prophylactic administration of intravenous paracetamol for prevention of post-spinal anesthesia shivering among parturients undergoing cesarean section at a tertiary specialized hospital: a prospective cohort study, 2025. *Ann. Med. Surg.* **2026**. [doi:10.1097/MS9.0000000000005395](https://doi.org/10.1097/MS9.0000000000005395)
24. Prasetyo, A.I.; Ala Husain, A.A.; Takdir Musba, A.M.; Salam, S.H.; Ratnawati; Wijaya Tan, C. The Effect of Paracetamol Administration on Interleukin-6 Levels and the Incidence of Shivering in Cesarean Section Patients with Spinal Anesthesia. *Arch. Anesth. Crit. Care* **2025**. [doi:10.18502/aacc.v11i5.19917](https://doi.org/10.18502/aacc.v11i5.19917)
25. Anokwute, I.; Oham, A.; Kalu, E.; Madubuko, C.; Agunbiade, O.; Ogbuagu, T. Intravenous Ondansetron, Nefopam, and Paracetamol for Prevention of Post-Spinal Shivering During Caesarean Section: A Randomized, Controlled, Double-blind Study. *Int. J. Anesth. Clin. Med.* **2026**. [doi:10.11648/j.ijacm.20261402.14](https://doi.org/10.11648/j.ijacm.20261402.14)
26. Hopewell, S.; Chan, A.-W.; Collins, G.S.; Hróbjartsson, A.; Moher, D.; Schulz, K.F.; Tunn, R.; Aggarwal, R.; Berkwits, M.; Berlin, J.A.; et al. CONSORT 2025 statement: updated guideline for reporting randomised trials. *Lancet* **2025**. [doi:10.1016/S0140-6736(25)00672-5](https://doi.org/10.1016/S0140-6736(25)00672-5)
27. Kaneko, S.; Ichinomiya, T.; Sato, S.; Sekino, M.; Murata, H.; Hara, T. Effect of Perioperative Acetaminophen on Body Temperature after Cardiovascular Surgery with Cardiopulmonary Bypass. *Ann. Card. Anaesth.* **2021**. [doi:10.4103/aca.ACA_153_20](https://doi.org/10.4103/aca.ACA_153_20)

<p align="center"><img src="assets/divider.svg" width="100%" alt=""></p>

<p align="center"><sub><strong>Risetku</strong> · Reproducible clinical research analysis</sub></p>
