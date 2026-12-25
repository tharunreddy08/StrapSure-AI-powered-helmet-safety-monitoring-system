

# StrapSure

**Team Void Breakers** · Road Safety Hackathon 2027 · CoERS, IIT Madras · Theme 2

**Live Demo:** [https://strapsure-ai-helmet-safety-system.netlify.app/](https://strapsure-ai-helmet-safety-system.netlify.app/)

> **Status as of 25 December 2026:** This is a browser prototype. No field test has been conducted. Dashboard figures are generated sample data, and the four sites shown in the app are examples, not actual installations. Live camera analysis is switched off on the hosted link.

## 1. Theme and Problem Statement

**Theme 2: Protecting Two-Wheeler Riders and Pedestrians**

- In 2024, two-wheeler riders accounted for 46.2% of road deaths in India (81,780 people), and 54,122 riders and pillion passengers died without helmets. [Source: MoRTH – Road Accidents in India 2024](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%20-%202024.pdf).
- Wearing a helmet does not always mean wearing it correctly. A Bengaluru study reported that 92.4% of riders wore helmets, but only 38% wore them correctly. [Source: Bengaluru Helmet-Use Study, 2024](https://www.tandfonline.com/doi/full/10.1080/17457300.2024.2394484).
- A loosely fastened helmet is associated with approximately 1.9 times higher odds of head injury. [Source: Yu et al., 2011](https://academic.oup.com/ije/article/40/3/794/746475).
- Section 129 of the Motor Vehicles Act requires helmets to be securely fastened using straps. [Source: India Code](https://www.indiacode.nic.in/show-data?actid=AC_CEN_30_42_00009_198859_1517807326286\&orderno=139\&sectionId=28402\&sectionno=129).

Existing helmet monitoring approaches often focus on whether a helmet is present. StrapSure aims to go further by evaluating helmet type and chin-strap status.

## 2. Solution Overview

**StrapSure** is an AI-assisted helmet safety monitoring concept designed for locations where two-wheelers slow down, such as college gates, factory entrances and fuel stations.

It evaluates each rider and pillion passenger and provides one of three results:

| Result      | Condition                                                 | Safety Sign                                                       |
| ----------- | --------------------------------------------------------- | ----------------------------------------------------------------- |
| CORRECT     | Approved helmet type with chin strap fastened             | THANK YOU! RIDE SAFE / நன்றி! பாதுகாப்பான பயணம்                   |
| NOT CORRECT | No helmet, cap-type or half-shell helmet, or strap undone | FASTEN YOUR STRAP / பட்டையைக் கட்டுங்கள்                          |
| CANNOT TELL | Strap hidden or detection confidence insufficient         | PLEASE CHECK YOUR HELMET / தயவுசெய்து தலைக்கவசத்தை சரிபார்க்கவும் |

StrapSure records counts and calculates correct-use rates for sign-on and sign-off periods. This helps evaluate whether displaying a safety message can improve helmet compliance.

**Target users:**

- Colleges and educational institutions.
- Factories and industrial entrances.
- Delivery hubs.
- Fuel stations.
- District Road Safety Committees and traffic police for survey purposes.

The prototype does not issue fines or challans.

## 3. Key Features

### 1. Helmet Type Detection

- Identify whether a rider is wearing a helmet.
- Classify helmet types such as cap/half-shell, open-face and full-face.
- Identify cases where no helmet is detected.

### 2. Chin Strap Detection

- Analyse whether the helmet's chin strap is fastened or undone.
- Identify unclear strap visibility.
- Avoid unreliable decisions when the strap cannot be seen clearly.

### 3. Multi-Rider and Pillion Detection — New Feature

- Detect multiple motorcycles and people in the camera frame.
- Identify the driver and pillion passenger separately.
- Analyse each person's helmet independently.
- Evaluate the helmet type and chin-strap status of every detected person.
- Display separate helmet compliance results for each detected person.

### 4. Uncertain Detection

- Display CANNOT TELL when the strap is hidden by a scarf, glare or camera angle.
- Use confidence thresholds to reduce unreliable decisions.
- Combine readings across multiple frames.

### 5. Real-Time Safety Alerts

- Display safety messages based on helmet compliance.
- Support English and Tamil.
- Provide three states: CORRECT, NOT CORRECT and CANNOT TELL.

### 6. Analytics and Reports

- Monitor helmet compliance statistics.
- Compare sign-on and sign-off data.
- Filter records by example site.
- Export reports in CSV format.

## 4. How It Works

The system follows this workflow:

1. **Camera Input:** Capture the two-wheeler and people in the camera frame.
2. **Vehicle and Person Detection:** Identify motorcycles and people.
3. **Rider Identification:** Identify the driver and pillion passenger separately.
4. **Head and Chin Analysis:** Extract the relevant head and chin regions.
5. **Helmet Analysis:** Identify helmet type and chin-strap status independently for each person.
6. **Frame Voting:** Combine predictions over approximately one second.
7. **Final Decision:** Determine CORRECT, NOT CORRECT or CANNOT TELL.
8. **Safety Sign:** Display the appropriate English and Tamil message.

## 5. Prototype Implementation

### What is implemented in the browser prototype

- Decision rules.
- Confidence-based voting logic.
- Safety sign states.
- Sample scene demonstrations.
- Counts and analytics.
- CSV export.
- Application settings.

### Demonstration data

- Four sample scenes with scripted readings.
- A scripted five-frame voting demonstration.
- A generated 14-day dataset.
- Four example sites.

The dataset is generated inside the application using a fixed seed. It is not collected from real riders. The sign-on and sign-off comparison is illustrative and does not represent a measured real-world effect.

### Live Vision AI Mode

The intended live mode sends a camera frame to a server, which requests helmet type, strap status and confidence information from a hosted vision model.

**Important:** Confirm the exact vision model, server file, API configuration and image-storage behaviour before presenting this as a verified implementation.

The long-term design is intended to use on-device models, including an object detector, a pose-estimation model and two custom classifiers. These on-device models are not yet built.

## 6. Decision Rules

1. No helmet, cap-type helmet or half-shell helmet: NOT CORRECT when the reading is sufficiently confident.
2. Helmet reading below the confidence threshold: CANNOT TELL.
3. Strap not visible or strap confidence below the threshold: CANNOT TELL.
4. Strap detected as undone: NOT CORRECT.
5. Strap detected as fastened with an acceptable helmet type: CORRECT.
6. For multiple people on one motorcycle, evaluate each person separately. If any person is NOT CORRECT, the overall sign displays NOT CORRECT. Otherwise, if any person is CANNOT TELL, the overall sign displays CANNOT TELL.
7. The voting system combines readings within the configured time window and locks a result when at least two readings agree with a share of 55% or more.

**Default settings:**

- Confidence threshold: 72%.
- Voting window: 1.0 second.

## 7. Technology Stack

| Category          | Technology                                                               |
| ----------------- | ------------------------------------------------------------------------ |
| Frontend          | React, Vite                                                              |
| Styling           | Tailwind CSS                                                             |
| Charts            | Recharts                                                                 |
| Icons             | Lucide Icons                                                             |
| Fonts             | Outfit, Plus Jakarta Sans, JetBrains Mono, Noto Sans Tamil               |
| Planned AI stack  | Python, OpenCV, PyTorch                                                  |
| Planned AI models | Pretrained object detector, pose-estimation model and custom classifiers |
| Hosting           | Netlify                                                                  |

Exact model names and versions should be added after implementation is confirmed.

## 8. Setup and Installation

### Hosted Demo

Open the application:

[https://strapsure-ai-helmet-safety-system.netlify.app/](https://strapsure-ai-helmet-safety-system.netlify.app/)

Explore:

- Live Monitoring and Demo Presets.
- Digital Safety Sign.
- Analytics and Reports.
- Site filters and CSV export.

### Run Locally

Make sure Node.js and npm are installed.

Clone the repository:

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <PROJECT_FOLDER>
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL shown in the terminal.

**Note:** Verify these commands against the project's actual `package.json`. Live Vision AI requires its server and API key configuration.

## 9. Data and Components

### Prototype Data

- Four sample scene images.
- Generated 14-day dataset.
- Four example monitoring sites.
- No real rider data.
- No public dataset used for the current browser prototype.

### Datasets Planned for Future Model Development

- AI City Challenge Track 5.
- Hugging Face traffic helmet violation dataset.
- Roboflow motorcycle helmet dataset.
- Custom chin-strap images collected from volunteers with consent.

Dataset licences and usage permissions must be checked before training or redistribution.

### Hardware Components

| Component                       | Purpose                    |
| ------------------------------- | -------------------------- |
| Camera                          | Capture two-wheeler riders |
| Raspberry Pi 5 or Android phone | Planned processing unit    |
| LED display panel               | Display safety messages    |
| Power supply                    | Power the field unit       |

**Estimated future field-unit cost:** ₹10,000–₹15,000 per gate. This is an initial estimate, not a confirmed quotation.

## 10. Privacy and Safety

- No face recognition.
- No number-plate recognition.
- No automatic fines or challans.
- Prototype analytics use browser local storage.
- Settings provide an option to clear locally stored counts.
- Future field deployment should process data on-device where possible and follow consent and data-protection requirements.

## 11. Testing and Results

**Testing date:** 25 December 2026.

The hosted browser prototype was checked in Chromium using desktop and mobile-sized windows.

| Test                                                     | Result                            |
| -------------------------------------------------------- | --------------------------------- |
| Six application sections load without sideways scrolling | Pass                              |
| Compliant helmet demonstration                           | CORRECT, 5 of 5 frames            |
| Driver and pillion demonstration with undone strap       | NOT CORRECT, evaluated separately |
| Cap helmet demonstration                                 | NOT CORRECT, 5 of 5 frames        |
| Obscured strap demonstration                             | CANNOT TELL, 5 of 5 frames        |
| English and Tamil safety sign states                     | Pass                              |
| Analytics site filter and CSV export                     | Pass                              |
| Hosted Live Vision AI mode                               | Fails; server routes are absent   |

## 12. Limitations

- A full-face helmet's chin bar can hide the strap from a front-facing camera.
- Live analysis currently processes frames approximately every 3.5 seconds, so the one-second voting window may rely on a single frame.
- The system does not verify the ISI certification mark.
- Real-world model accuracy has not been established.
- Night, rain and glare performance have not been validated.
- The hosted prototype is not a completed field-deployment system.



## 13. Team

**Team Name:** Void Breakers  
**Institution:** St. Joseph's College of Engineering, Chennai  
**Event:** Road Safety Hackathon 2027 – CoERS, IIT Madras  
**Theme:** Theme 2 – Protecting Two-Wheeler Riders and Pedestrians

- Gayathiri A S
- Harshini N
- Vidhusan V
- Tharun Reddy S

---

**StrapSure – Beyond Helmet Detection, Towards Safer Riding.**

