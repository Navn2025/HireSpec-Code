# 🚀 Quick Setup Guide

## Step 1: Install Dependencies

### Backend

```powershell
cd backend
npm install
```

### Frontend

```powershell
cd frontend
npm install
```

## Step 2: Configure Groq API

1. Get your Groq API key from https://console.groq.com
2. Open `backend\.env`
3. Add your API key:
   ```
   GROQ_API_KEY=your_actual_key_here
   ```

## Step 3: Install Required Compilers

For full language support, install:

- **Python**: https://www.python.org/downloads/
- **Java JDK**: https://www.oracle.com/java/technologies/downloads/
- **GCC/G++**: Install MinGW from https://www.mingw-w64.org/

## Step 4: Start the Application

### Terminal 1 - Backend

```powershell
cd backend
npm start
```

### Terminal 2 - Frontend

```powershell
cd frontend
npm start
```

## Step 5: Access the Application

Open your browser to: http://localhost:3000

## 🎉 You're Ready!

Start coding and let Groq AI analyze your code!

---

## Troubleshooting

### "Cannot find module" error

```powershell
npm install
```

### Port already in use

Change PORT in `backend\.env`

### Groq API errors

- Check API key is valid
- Ensure you have API credits (free tier available)
- Verify internet connection

---

For detailed documentation, see: [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md)
