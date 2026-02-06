# Coding Platform with AI Analysis

A powerful coding platform that allows users to write code, execute it, and get AI-powered analysis using **Groq AI**. The platform generates comprehensive markdown reports highlighting mistakes, suggestions, and code quality metrics.

## 🌟 Features

- **Multi-Language Support**: Python, JavaScript, Java, C++, C
- **Live Code Execution**: Run code directly in the browser
- **AI-Powered Analysis**: Deep code analysis using **Groq AI**
- **Mistake Detection**: Identify syntax, runtime, logic, and quality issues
- **Quality Scoring**: Get a quality score (0-100) for your code
- **Complexity Analysis**: Time and space complexity evaluation
- **Best Practices**: Check adherence to coding best practices
- **Markdown Reports**: Download detailed reports as MD files
- **No Login Required**: Start coding immediately

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.x (for Python code execution)
- Java JDK (for Java code execution)
- GCC/G++ (for C/C++ code execution)
- **Groq API Key** from [console.groq.com](https://console.groq.com)

### Installation

1. **Clone the repository**

```bash
cd c:\Users\navne\Desktop\CodingPF
```

2. **Setup Backend**

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and add your Groq API key:

```
GROQ_API_KEY=your_actual_groq_api_key_here
```

3. **Setup Frontend**

```bash
cd ../frontend
npm install
```

### Running the Application

1. **Start Backend Server**

```bash
cd backend
npm start
```

Server runs on http://localhost:5000

2. **Start Frontend** (in a new terminal)

```bash
cd frontend
npm start
```

Frontend runs on http://localhost:3000

## 📖 Usage

1. **Select Language**: Choose from Python, JavaScript, Java, C++, or C
2. **Write Code**: Use the Monaco editor to write your code
3. **Add Input** (optional): Provide input if your program requires it
4. **Run Code**: Click "Run Code" to execute
5. **Analyze**: Click "Analyze" for AI-powered code review
6. **Generate Report**: Create a detailed markdown report
7. **Download**: Save the report as a .md file

## 🔧 Configuration

### Backend (.env)

```env
PORT=5000
NODE_ENV=development
GROQ_API_KEY=your_groq_api_key_here
CORS_ORIGIN=http://localhost:3000
MAX_EXECUTION_TIME=30000
MAX_CODE_LENGTH=10000
```

### Frontend (.env)

```env
REACT_APP_API_URL=http://localhost:5000/api
```

## 📂 Project Structure

```
CodingPF/
├── backend/
│   ├── routes/
│   │   ├── code.js          # Code execution endpoints
│   │   ├── analysis.js      # AI analysis endpoints
│   │   └── reports.js       # Report generation endpoints
│   ├── services/
│   │   ├── codeExecutor.js  # Code execution logic
│   │   ├── groqAnalyzer.js  # Groq AI integration
│   │   └── reportGenerator.js # MD report creation
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.js           # Main React component
│   │   ├── App.css          # Styles
│   │   └── index.js
│   ├── public/
│   └── package.json
└── PROJECT_DOCUMENTATION.md
```

## 🤖 Groq AI Integration

The platform uses **Groq AI** for intelligent code analysis:

- **Mistake Detection**: Identifies syntax, runtime, logic, and quality issues
- **Smart Suggestions**: Provides actionable improvement recommendations
- **Quality Scoring**: Evaluates code on a 0-100 scale
- **Complexity Analysis**: Analyzes time and space complexity
- **Best Practices**: Checks adherence to language-specific best practices

### Getting Groq API Key

1. Visit [console.groq.com](https://console.groq.com)
2. Sign up for a free account
3. Navigate to API Keys section
4. Generate an API key
5. Add it to your `backend/.env` file

**Note**: Groq offers generous free tier with ultra-fast inference!

## 🎨 Features Showcase

### Code Execution

- Real-time code execution in multiple languages
- Support for custom input
- Execution time tracking
- Error handling and display

### AI Analysis

- Comprehensive code review
- Categorized mistakes (syntax, runtime, logic, quality)
- Severity levels (critical, warning, info)
- Line-specific issue identification

### Reports

- Professional markdown formatting
- Code syntax highlighting
- Visual progress bars
- Downloadable .md files
- Includes all analysis results

## 🛡️ Security

- Sandboxed code execution
- Execution timeout limits (30 seconds)
- Input validation
- CORS protection
- No code stored on server

## 🐛 Troubleshooting

### Common Issues

**Backend won't start**

- Check if port 5000 is available
- Verify Node.js is installed
- Check .env file exists and is configured

**Code execution fails**

- Ensure language compiler/interpreter is installed
- Check PATH environment variables
- Verify temp directory permissions

**Groq AI analysis not working**

- Verify API key is valid
- Check internet connection
- Review API quota limits (free tier: 30 requests/min)

**Frontend can't connect to backend**

- Ensure backend is running on port 5000
- Check CORS settings
- Verify API_URL in frontend

## 🔄 Development

### Running in Development Mode

Backend with auto-reload:

```bash
cd backend
npm run dev
```

Frontend with hot reload:

```bash
cd frontend
npm start
```

## 📝 License

MIT License - See LICENSE file for details

## 🤝 Contributing

Contributions welcome! Please read CONTRIBUTING.md first.

## 📧 Support

For issues and questions:

- Check PROJECT_DOCUMENTATION.md
- Open an issue on GitHub
- Contact: your-email@example.com

## 🙏 Credits

- **Groq AI** for ultra-fast AI inference and code analysis
- **Monaco Editor** for the code editor
- **React** for the frontend framework
- **Express** for the backend server

---

**Happy Coding! 🚀**
