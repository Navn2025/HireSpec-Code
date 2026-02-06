const express=require('express');
const cors=require('cors');
const bodyParser=require('body-parser');
const morgan=require('morgan');
const dotenv=require('dotenv');

dotenv.config();

const app=express();
const PORT=process.env.PORT||5000;

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN||'http://localhost:3000',
    credentials: true
}));
app.use(bodyParser.json({limit: '10mb'}));
app.use(bodyParser.urlencoded({extended: true, limit: '10mb'}));
app.use(morgan('dev'));

// Import routes
const codeRoutes=require('./routes/code');
const analysisRoutes=require('./routes/analysis');
const reportRoutes=require('./routes/reports');
const sessionRoutes=require('./routes/session');
const questionRoutes=require('./routes/questions');
const aiQuestionsRoutes=require('./routes/aiQuestions');

// Routes
app.use('/api/code', codeRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/session', sessionRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/ai-questions', aiQuestionsRoutes);

// Health check
app.get('/health', (req, res) =>
{
    res.json({status: 'ok', message: 'Server is running with Groq AI'});
});

// Error handling middleware
app.use((err, req, res, next) =>
{
    console.error(err.stack);
    res.status(500).json({
        error: 'Internal Server Error',
        message: err.message,
        ...(process.env.NODE_ENV==='development'&&{stack: err.stack})
    });
});

// 404 handler
app.use((req, res) =>
{
    res.status(404).json({error: 'Route not found'});
});

app.listen(PORT, () =>
{
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🤖 AI Analysis powered by Groq`);
    console.log(`📝 Environment: ${process.env.NODE_ENV}`);
    console.log(`🌐 CORS enabled for: ${process.env.CORS_ORIGIN}`);
});

module.exports=app;
