# 🎓 CampusOS

### Your Academic World. One System.

![Version](https://img.shields.io/badge/Version-5.0-blue)
![React](https://img.shields.io/badge/React-Frontend-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6)
![Python](https://img.shields.io/badge/Python-Backend-3776AB)
![FastAPI](https://img.shields.io/badge/FastAPI-009688)
![AI](https://img.shields.io/badge/AI-OpenRouter-8B5CF6)
![Status](https://img.shields.io/badge/Status-Final_Edition-success)

## 📖 Overview

**CampusOS** is a full-stack AI-powered academic operating system designed to unify academic management, intelligent learning, personal productivity and career development within a single digital workspace.

The platform combines traditional campus management capabilities with generative AI to help students manage their academic responsibilities, prepare for examinations, interact with learning materials and develop career-ready skills.

CampusOS is developed as an independent engineering and AI application development project.

---

## 🎯 Project Objectives

- Centralize academic information and student activities.
- Simplify attendance and coursework management.
- Provide intelligent, AI-assisted learning.
- Improve examination preparation.
- Support career development and interview preparation.
- Enhance student productivity.
- Provide privacy-conscious AI integration.
- Reduce dependency on multiple disconnected academic applications.

---

## ✨ Key Features

### 🎓 Academic Management

- Student dashboard
- Faculty and administrator portals
- Attendance tracking
- QR-based attendance functionality
- Attendance percentage projections
- Academic schedules
- Coursework management
- Academic history
- Student profile management

### 🤖 AI Academic Assistant

- OpenRouter-powered AI conversations
- Streaming AI responses
- Academic question answering
- Configurable AI models
- Local study assistance
- Optional conversation history
- Consent-based cloud AI processing

### 📚 Intelligent Document Analysis

- PDF document uploads
- Multiple-document support
- Document text extraction
- Document-grounded question answering
- Academic content summarization
- Revision assistance

### 📝 Examination Preparation

- 2-mark answer preparation
- 13-mark answer preparation
- 16-mark answer preparation
- AI-assisted question paper generation
- Revision notes generation
- Flashcards
- Quizzes
- Self-assessed mock examinations

### 💼 Career Development

- Resume review assistance
- Interview question generation
- Mock interview preparation
- Career guidance assistance
- Placement management

### ⏱️ Productivity Tools

- Focus timer
- Study planner
- Deadline-based task organization
- Academic reminders
- Manual mind maps
- Personal learning workspace

### 🎙️ Voice-Enabled Learning

- Browser-supported speech recognition
- Voice-to-text input
- Text-to-speech responses
- Voice-assisted academic interactions

Voice functionality depends on browser support and permissions.

---

## 🖼️ Application Screenshots

### Login and Role Selection

![Login and Role Selection](screenshots/01-login.png)

### Student Dashboard

![Student Dashboard](screenshots/02-student-dashboard.png)

### Faculty Dashboard

![Faculty Dashboard](screenshots/03-faculty-dashboard.png)

### Attendance Management

![Attendance Management](screenshots/04-attendance.png)

### Academic Timetable

![Academic Timetable](screenshots/05-timetable.png)

### AI-Powered Study Room

![AI-Powered Study Room](screenshots/06-study-room.png)

### Placement Management

![Placement Management](screenshots/07-placements.png)

### Campus Community Board

![Campus Community Board](screenshots/08-campus-board.png)

### Campus Assistant

![Campus Assistant](screenshots/09-campus-assistant.png)

### Department Analytics

![Department Analytics](screenshots/10-department-analytics.png)

### Head of Department Dashboard

![Head of Department Dashboard](screenshots/11-hod-dashboard.png)

### Marks and GPA Management

![Marks and GPA Management](screenshots/12-marks-and-gpa.png)

### Administrator Account Management

![Administrator Account Management](screenshots/13-account-management.png)

---

## 🛠️ Technology Stack

| Category | Technology |
|---|---|
| Frontend | React.js |
| Programming Language | TypeScript |
| Build Tool | Vite |
| Styling | CSS |
| Backend | Python |
| API Framework | FastAPI |
| Database | SQLite |
| AI Integration | OpenRouter |
| API Communication | REST API |
| AI Streaming | NDJSON |
| Document Processing | Python-based PDF extraction |
| Voice Integration | Web Speech API |
| Containerization | Docker |
| Version Control | Git and GitHub |
| CI Configuration | GitHub Actions |

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Students, Faculty and Administrators] --> B[React and TypeScript Frontend]
    B --> C[FastAPI Backend]
    C --> D[Authentication and Permissions]
    C --> E[Academic Management]
    C --> F[AI Learning Engine]
    C --> G[Career and Productivity Tools]
    E --> H[(SQLite Database)]
    D --> H
    F --> I[Local Study Assistant]
    F --> J[Document Processing]
    F --> K[OpenRouter API]
    G --> H
```

CampusOS follows a modular full-stack architecture that separates the frontend interface, backend services, academic data management and AI integration.

---

## 📂 Project Structure

```text
CampusOS/
├── .github/
│   └── workflows/
├── .vscode/
├── server/
│   └── Backend application modules
├── web/
│   ├── src/
│   └── public/
├── tests/
├── screenshots/
├── .dockerignore
├── .gitignore
├── Dockerfile
├── README.md
├── SETUP.md
├── UPGRADE.md
├── VERSION4.md
├── VERSION5.md
├── THIRD-PARTY-NOTICES.txt
└── run.py
```

---

## ⚙️ Installation and Setup

### Prerequisites

Ensure that the following tools are installed:

- Python 3
- Node.js
- npm
- Git
- OpenRouter API key for optional cloud AI functionality

### Step 1 — Clone the Repository

```bash
git clone https://github.com/Waseem2211-ul/CampusOS.git
cd CampusOS
```

### Step 2 — Configure Environment Variables

Create a `.env` file inside the project root.

```env
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=openrouter/free
```

Obtain an API key from:

https://openrouter.ai/keys

Never commit your API key or `.env` file to GitHub.

### Step 3 — Launch CampusOS

```bash
python3 run.py --studio
```

Follow the terminal instructions and open the local application URL displayed by the launcher.

Refer to `SETUP.md` for additional installation instructions and dependency requirements.

---

## 🧠 AI Integration

CampusOS integrates OpenRouter to provide cloud-based generative AI capabilities.

The AI learning environment supports:

- Academic question answering
- Document-grounded conversations
- Examination preparation
- Revision material generation
- Resume review
- Interview preparation
- Streaming responses

CampusOS also includes local study assistance for supported workflows without requiring cloud AI processing.

Cloud AI functionality depends on internet connectivity, API availability and the selected model.

AI-generated academic answers should be verified against trusted learning materials.

---

## 🔐 Security and Privacy

CampusOS incorporates privacy-conscious development practices, including:

- Role-based access controls
- Environment-based API key configuration
- Explicit consent for cloud AI processing
- Optional conversation history
- Exclusion of sensitive environment files from version control
- Local academic data storage
- Separation of frontend and backend responsibilities

CampusOS is currently a portfolio and development project. A comprehensive production security audit is required before handling real institutional or student data.

---

## 🧪 Testing

CampusOS includes automated backend regression tests.

| Verification | Status |
|---|---|
| Backend regression tests | 11/11 passed |
| Authentication and permissions | Covered by existing tests |
| Attendance functionality | Covered by existing tests |
| Academic management | Covered by existing tests |
| PDF extraction | Covered by existing tests |
| Local study assistance | Covered by existing tests |
| Mocked cloud AI requests | Covered by existing tests |
| Frontend production build | Pending independent verification |
| Live AI integration | Requires environment-specific testing |
| Production security audit | Pending |

Run the backend test suite using:

```bash
python3 -m unittest discover -v
```

GitHub Actions configuration is included to support automated verification.

---

## 📈 Version History

| Version | Development Milestone |
|---|---|
| 1.0 | Initial campus management foundation |
| 2.0 | Academic workspace and AI integration |
| 3.0 | Streaming AI conversations and enhanced learning tools |
| 4.0 | Examination preparation and career development tools |
| 5.0 | Voice-enabled learning, focus timer, study planning and final branding |

**Current version: CampusOS 5.0 — Final Edition**

---

## 🚀 Deployment

CampusOS includes Docker configuration to support container-based deployment.

Potential hosting platforms include:

- Render
- Railway
- Self-hosted Linux servers
- Docker-compatible cloud environments

Public deployment requires additional verification of authentication, database persistence, API rate limits, environment variables and production security.

A live deployment URL will be added once production deployment is completed.

---

## 🔮 Potential Future Scope

CampusOS 5.0 represents the finalized feature set of this project.

Potential future research and development opportunities include:

- Institution-wide deployment
- PostgreSQL database migration
- Mobile application integration
- Advanced learning analytics
- Personalized AI learning recommendations
- Learning management system integrations
- Multilingual academic assistance
- Advanced offline learning capabilities

These are potential extensions, not currently implemented features.

---

## 🎓 Skills Demonstrated

- Full-stack application development
- Generative AI integration
- REST API development
- Prompt engineering
- React and TypeScript development
- Python backend development
- Database management
- Software architecture
- Authentication and authorization
- Document processing
- Automated software testing
- Git and GitHub workflows
- Docker configuration
- UI/UX development

---

## 👨‍💻 Developer

### Mohammed Waseem A

**Aspiring AI Application Developer**

Bachelor of Engineering — Computer Science and Engineering

Passionate about building intelligent applications, integrating generative AI into practical software solutions and developing modern full-stack digital experiences.

- GitHub: [Waseem2211-ul](https://github.com/Waseem2211-ul)
- Project: [CampusOS](https://github.com/Waseem2211-ul/CampusOS)

---

## 📜 License and Third-Party Notices

Refer to `THIRD-PARTY-NOTICES.txt` for information about third-party components.

No additional open-source license is granted unless explicitly included in this repository.

---

## 🙏 Acknowledgements

CampusOS utilizes technologies and developer ecosystems including:

- React
- TypeScript
- Python
- FastAPI
- Vite
- OpenRouter
- SQLite
- Docker
- GitHub

---

## ⭐ Support

If you find CampusOS interesting, consider starring the repository.

Feedback and constructive suggestions are welcome through GitHub Issues.

---

### CampusOS 5.0

**Your Academic World. One System.**

Designed and developed by Mohammed Waseem A.
