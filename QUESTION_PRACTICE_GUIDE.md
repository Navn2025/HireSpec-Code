# Question Practice System - Complete Guide

## 🎯 Overview

The Question Practice System allows users to select and solve coding problems with multiple difficulty levels, company tags, topics, and domains. It integrates seamlessly with the existing code execution and AI analysis features.

## 📋 Features

### Question Bank

- **9 Diverse Problems** covering various difficulty levels:
  - **Easy**: Two Sum, Valid Palindrome, Valid Parentheses
  - **Medium**: Longest Substring Without Repeating Characters, Container With Most Water, Binary Tree Level Order Traversal, Merge Intervals
  - **Hard**: Median of Two Sorted Arrays, Trapping Rain Water

### Filtering System

- **Difficulty**: Easy, Medium, Hard
- **Companies**: Google, Amazon, Facebook, Microsoft, LinkedIn, Apple, Adobe
- **Topics**: Arrays, Strings, Hash Table, Two Pointers, Sliding Window, Tree, BFS, Stack, Binary Search, Sorting
- **Domains**: Data Structures, Algorithms

### Selection Modes

1. **Random Mode** 🎲: Get a random question matching your filters
2. **Browse Mode** 📋: See all questions and select one manually

## 🏗️ Architecture

### Backend Components

#### 1. Question Bank Service (`backend/services/questionBank.js`)

**Purpose**: Core question repository and data management

**Key Functions**:

- `initializeQuestions()`: Creates question database with 9 problems
- `filterQuestions(filters)`: Filters questions by difficulty, company, topics, domain
- `getRandomQuestion(filters)`: Returns random question matching criteria
- `markQuestionSolved(userId, questionId, result)`: Tracks user progress
- `getUserProgress(userId)`: Returns solved questions and statistics

**Question Structure**:

```javascript
{
  id: String,
  title: String,
  difficulty: 'easy' | 'medium' | 'hard',
  domain: String,
  topics: [String],
  companies: [String],
  description: String,
  examples: [{input, output, explanation}],
  constraints: [String],
  starterCode: {
    python: String,
    javascript: String,
    java: String,
    cpp: String
  },
  hints: [String],
  complexity: {time, space}
}
```

#### 2. Question Routes (`backend/routes/questions.js`)

**Purpose**: RESTful API endpoints for question management

**Endpoints**:

| Method | Endpoint                          | Purpose                            |
| ------ | --------------------------------- | ---------------------------------- |
| GET    | `/api/questions/filters`          | Get available filter options       |
| GET    | `/api/questions/random`           | Get random question with filters   |
| GET    | `/api/questions`                  | List all questions (with filters)  |
| GET    | `/api/questions/:id`              | Get specific question details      |
| POST   | `/api/questions/submit`           | Submit solution and track progress |
| GET    | `/api/questions/progress/:userId` | Get user's solved questions        |
| GET    | `/api/questions/stats/overview`   | Get question bank statistics       |

**Example API Usage**:

```javascript
// Get random medium difficulty question from Google
GET /api/questions/random?difficulty=medium&company=google

// Get all questions about arrays and hash tables
GET /api/questions?topics=arrays,hash-table

// Submit solution
POST /api/questions/submit
{
  "userId": "user_123",
  "questionId": "q1",
  "language": "python",
  "code": "def twoSum(nums, target)...",
  "executionResult": {...}
}
```

### Frontend Components

#### 1. QuestionSelector (`frontend/src/components/QuestionSelector.js`)

**Purpose**: Interactive UI for selecting questions with filters

**Features**:

- Visual stats overview (total, easy, medium, hard counts)
- Two view modes: Random and Browse All
- Multi-criteria filtering
- Real-time question count updates
- Responsive design for mobile/tablet/desktop

**Props**:

- `onQuestionSelect(question)`: Callback when question is selected
- `onClose()`: Callback to close the selector

**State Management**:

```javascript
{
  filters: {difficulties, companies, topics, domains},
  selectedFilters: {difficulty, company, topics[], domain},
  questionsList: [],
  viewMode: 'random' | 'list'
}
```

#### 2. ProblemDisplay (`frontend/src/components/ProblemDisplay.js`)

**Purpose**: Shows selected question with all details

**Features**:

- Difficulty badge with color coding
- Company and topic tags
- Problem description with examples
- Constraints section
- Collapsible hints (reveal one at a time)
- Expected complexity (time/space)
- Load starter code buttons for each language

**Props**:

- `question`: Question object to display
- `onClose()`: Callback to close the display
- `onLoadStarterCode(code, language)`: Callback to load starter code into editor

**Interactive Elements**:

- Click hints to reveal them one by one
- Load starter code in Python, JavaScript, Java, or C++
- Close button to return to editor

#### 3. App Integration (`frontend/src/App.js`)

**New Features**:

- 🎯 **Practice Questions** button in toolbar
- Question selector modal overlay
- Problem display above editor
- Automatic button toggle: "Run Code" → "Submit Solution" when question selected
- Progress tracking and feedback on submission

**State Variables**:

```javascript
const [showQuestionSelector, setShowQuestionSelector] = useState(false);
const [currentQuestion, setCurrentQuestion] = useState(null);
const [userId] = useState("user_" + Date.now());
```

**New Handlers**:

- `handleQuestionSelect`: Selects a question and closes selector
- `handleLoadStarterCode`: Loads starter code into Monaco editor
- `handleSubmitSolution`: Runs code and submits to question API

## 🎨 Styling

### Color Scheme

- **Easy**: #43e97b (green)
- **Medium**: #ffc107 (yellow/orange)
- **Hard**: #ff5252 (red)
- **Primary**: #667eea (purple gradient)
- **Background**: #1e1e2e → #2a2a3e (dark gradient)

### Responsive Breakpoints

- **Desktop**: > 768px (full grid layout)
- **Tablet**: 481px - 768px (2-column grid for stats)
- **Mobile**: ≤ 480px (single column layout)

## 📊 User Flow

### Selecting a Question

1. User clicks **"🎯 Practice Questions"** button
2. Question selector modal appears
3. View filter options and statistics
4. **Random Mode**:
   - Apply filters (optional)
   - Click "🎲 Get Random Question"
5. **Browse Mode**:
   - Click "📋 Browse All"
   - Apply filters to narrow down
   - Click on any question card

### Solving a Question

1. Question appears above the editor
2. Read description, examples, constraints
3. Click **"Load Starter Code"** for desired language
4. Starter code loads into Monaco editor
5. Write solution
6. If stuck, reveal **hints** one at a time
7. Click **"✅ Submit Solution"** (button automatically changes)
8. Code runs and submits to backend
9. Get feedback:
   - ✅ **Solved**: Congratulations message with time
   - ❌ **Not solved**: Encouragement to try again

### Viewing Progress

- Backend tracks all attempts and solved questions
- Use `/api/questions/progress/:userId` to see:
  - Total solved (by difficulty)
  - Success rate
  - Time spent
  - Recent attempts

## 🔧 Integration with Existing Features

### Code Execution

- Question submission uses existing `handleRunCode` function
- Execution result passed to `/api/questions/submit`
- Automatic quality analysis via Groq AI

### Anti-Cheat System

- Works seamlessly with question practice
- Session violations tracked during problem solving
- Trust score affects submission credibility

### AI Analysis

- Can analyze solution code after submission
- Provides suggestions and quality score
- Works with all programming languages

## 📈 Data Flow

```
User → QuestionSelector → API (/api/questions/random)
                       ↓
            Question Selected
                       ↓
            ProblemDisplay → Load Starter Code
                       ↓
            Monaco Editor (user codes)
                       ↓
            Submit Solution → handleRunCode → API (/api/code/execute)
                       ↓                            ↓
            API (/api/questions/submit) ← Execution Result
                       ↓
            Progress Tracked → Feedback to User
```

## 🚀 Usage Examples

### Example 1: Practice Easy Array Problems from Google

```javascript
// User selects filters:
- Difficulty: Easy
- Company: Google
- Topics: Arrays

// Clicks "Get Random Question"
// Receives: "Two Sum" problem
// Loads Python starter code
// Writes solution
// Submits → ✅ Solved!
```

### Example 2: Browse All Medium Tree Problems

```javascript
// User switches to "Browse All" mode
- Difficulty: Medium
- Topics: Tree, BFS

// Sees: "Binary Tree Level Order Traversal"
// Clicks question card
// Studies problem, reveals hint 1
// Loads JavaScript starter code
// Solves problem
// Submits → ✅ Solved in 3m 45s!
```

## 🛠️ Future Enhancements

### Potential Additions

1. **User Authentication**: Persistent progress tracking
2. **Database Integration**: PostgreSQL or MongoDB for questions
3. **Test Cases**: Show which test cases pass/fail
4. **Leaderboard**: Compare times and solutions
5. **Discussion Forum**: User comments and solutions
6. **Custom Questions**: Users create and share problems
7. **Collections**: Curated problem sets (e.g., "Top 50 Interview Questions")
8. **Video Solutions**: Tutorial videos for each problem
9. **Similar Problems**: Recommendations after solving
10. **Submission History**: View all past attempts

### Scalability

- Replace in-memory storage with Redis/PostgreSQL
- Add caching layer for frequently accessed questions
- Implement CDN for static assets
- Add rate limiting for API endpoints
- Implement pagination for large question lists

## 📝 API Response Examples

### Get Random Question

```json
{
  "success": true,
  "question": {
    "id": "q1",
    "title": "Two Sum",
    "difficulty": "easy",
    "domain": "data-structures",
    "topics": ["arrays", "hash-table"],
    "companies": ["google", "amazon", "facebook"],
    "description": "Given an array of integers...",
    "examples": [...],
    "constraints": [...],
    "starterCode": {
      "python": "def twoSum(nums, target):\n    pass",
      "javascript": "function twoSum(nums, target) {\n    \n}",
      "java": "class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        \n    }\n}",
      "cpp": "class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        \n    }\n};"
    },
    "hints": ["Try using a hash table...", "..."],
    "complexity": {
      "time": "O(n)",
      "space": "O(n)"
    }
  }
}
```

### Submit Solution

```json
{
  "success": true,
  "result": {
    "solved": true,
    "firstSolve": true,
    "completionTime": 225000,
    "attempts": 3
  },
  "userProgress": {
    "totalSolved": 5,
    "easySolved": 2,
    "mediumSolved": 2,
    "hardSolved": 1
  }
}
```

### Get User Progress

```json
{
  "success": true,
  "userId": "user_123",
  "progress": {
    "totalSolved": 5,
    "totalAttempts": 12,
    "solvedQuestions": ["q1", "q2", "q3", "q4", "q5"],
    "byDifficulty": {
      "easy": { "solved": 2, "attempts": 3 },
      "medium": { "solved": 2, "attempts": 5 },
      "hard": { "solved": 1, "attempts": 4 }
    },
    "recentAttempts": [
      {
        "questionId": "q1",
        "solved": true,
        "timestamp": "2024-01-15T10:30:00Z",
        "attempts": 3
      }
    ]
  }
}
```

## 🎓 Learning Path

### Beginner Track

1. Start with **Easy** difficulty, **Arrays** topic
2. Master Two Sum variations
3. Move to **Easy Strings** (palindrome, anagram)
4. Practice **Easy Stack** problems

### Intermediate Track

1. **Medium Arrays** with Two Pointers
2. **Medium Strings** with Sliding Window
3. **Medium Trees** with BFS/DFS
4. **Medium Sorting** algorithms

### Advanced Track

1. **Hard Arrays** (Trapping Rain Water)
2. **Hard Binary Search** (Median of Two Sorted Arrays)
3. **Hard Dynamic Programming**
4. **Hard Graph** problems

## 🔍 Troubleshooting

### Common Issues

**Q: "No questions found" error**

- Check if filters are too restrictive
- Try clearing all filters
- Verify backend is running on port 5000

**Q: Starter code doesn't load**

- Ensure question is properly selected
- Check browser console for errors
- Verify Monaco editor is initialized

**Q: Submission not tracked**

- Check userId generation
- Verify API endpoint is reachable
- Check network tab for failed requests

**Q: Modal won't close**

- Click outside the modal
- Press ESC key
- Use the ✕ close button

## 📦 Files Created/Modified

### New Files

1. `backend/services/questionBank.js` - Question repository
2. `backend/routes/questions.js` - API endpoints
3. `frontend/src/components/QuestionSelector.js` - Question selector UI
4. `frontend/src/components/QuestionSelector.css` - Selector styles
5. `frontend/src/components/ProblemDisplay.js` - Problem display UI
6. `frontend/src/components/ProblemDisplay.css` - Problem styles

### Modified Files

1. `backend/server.js` - Added question routes
2. `frontend/src/App.js` - Integrated components
3. `frontend/src/App.css` - Added btn-question styles

## 🎉 Success Metrics

Track these metrics to measure success:

- **Engagement**: Number of questions attempted per user
- **Completion Rate**: Percentage of attempted questions solved
- **Time to Solve**: Average time per difficulty level
- **Filter Usage**: Most popular filter combinations
- **Starter Code Usage**: Which languages are most popular
- **Hint Usage**: Average hints revealed per question

---

**System Status**: ✅ Fully Integrated and Ready to Use
**Total Questions**: 9 (3 Easy, 4 Medium, 2 Hard)
**Supported Languages**: Python, JavaScript, Java, C++
**API Endpoints**: 7 fully functional routes
**Frontend Components**: 2 new components with complete styling
