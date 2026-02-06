# LeetCode-Style Question System - Complete Setup

## 🎯 Overview

The question practice system now works **exactly like LeetCode** with:

- ✅ Hidden test cases
- ✅ Automatic validation
- ✅ Visible vs Hidden test results
- ✅ No test code visible to users
- ✅ Real-time test execution
- ✅ LeetCode-style output format

## 🚀 Key Features

### 1. Hidden Test Cases

- Users **never see** the actual test cases in the code
- Only input/output examples are shown in the problem description
- Test cases are stored securely on the backend
- Users submit clean function code without any test invocations

### 2. Automatic Test Validation

- Code is validated against **5+ test cases** per problem
- Mix of **visible** (shown in examples) and **hidden** test cases
- Real-time execution with detailed results
- Pass/fail status for each test case

### 3. LeetCode-Style Starter Code

**Before (Old System):**

```python
def two_sum(nums, target):
    # Write your code here
    pass

# Test - VISIBLE TO USER
nums = [2, 7, 11, 15]
target = 9
print(two_sum(nums, target))
```

**After (New System):**

```python
def two_sum(nums, target):
    # Write your code here
    pass
```

Clean function only - no visible tests!

### 4. Test Results Display

```
🎉 Accepted! All test cases passed.

═══════════════════════════════════════
Test Results: 5/5 passed
Hidden Tests: 3/3 passed
═══════════════════════════════════════

Visible Test Cases:

Test Case 1: ✅ PASS
Input: {"nums":[2,7,11,15],"target":9}
Expected: [0,1]
Your Output: [0,1]
Time: 45ms

Test Case 2: ✅ PASS
Input: {"nums":[3,2,4],"target":6}
Expected: [1,2]
Your Output: [1,2]
Time: 38ms
```

## 📁 Architecture

### Backend Components

#### 1. **testRunner.js** (NEW)

Location: `backend/services/testRunner.js`

**Purpose**: Executes user code against hidden test cases

**Key Methods**:

- `runTests(code, language, testCases, functionName)` - Runs all tests
- `runSingleTest()` - Tests one case
- `generateTestCode()` - Creates test wrapper code
- `executeCode()` - Runs in isolated environment
- `compareOutputs()` - Validates results

**Security Features**:

- 5-second timeout per test
- Isolated temp directory
- Automatic cleanup
- Error handling

**Supported Languages**:

- Python
- JavaScript
- Java
- C++

#### 2. **questionBank.js** (UPDATED)

Location: `backend/services/questionBank.js`

**New Structure**:

```javascript
{
  id: "uuid",
  title: "Two Sum",
  difficulty: "easy",
  description: "...",
  examples: [...],  // Visible to users
  testCases: [      // HIDDEN from users
    {
      input: {nums: [2,7,11,15], target: 9},
      output: [0, 1],
      hidden: false  // Visible in examples
    },
    {
      input: {nums: [3,3], target: 6},
      output: [0, 1],
      hidden: true   // Completely hidden
    }
  ],
  functionName: {   // HIDDEN from users
    python: "two_sum",
    javascript: "twoSum",
    java: "twoSum",
    cpp: "twoSum"
  },
  starterCode: {...}  // Clean code only
}
```

**New Methods**:

- `sanitizeQuestion()` - Strips test cases before sending to frontend
- All get methods now return sanitized questions

#### 3. **questions.js** (UPDATED)

Location: `backend/routes/questions.js`

**New Endpoints**:

**POST /api/questions/run-tests**

```javascript
Request: {
  questionId: "uuid",
  language: "python",
  code: "def two_sum(nums, target):\n    return [0, 1]"
}

Response: {
  success: true,
  results: {
    allPassed: true,
    totalTests: 5,
    passedTests: 5,
    failedTests: 0,
    hiddenPassed: 3,
    hiddenTotal: 3,
    visibleTests: [...]  // Only non-hidden results
  }
}
```

**POST /api/questions/submit** (UPDATED)

- No longer needs `executionResult` parameter
- Runs tests internally
- Returns detailed test results
- Updates user progress only on full pass

### Frontend Components

#### 1. **App.js** (UPDATED)

Location: `frontend/src/App.js`

**Modified Functions**:

**handleSubmitSolution()** - Now shows LeetCode-style output:

```javascript
const handleSubmitSolution = async () => {
  // No longer calls handleRunCode first
  // Directly submits to /questions/submit
  // Test runner executes code on backend
  // Shows formatted results with pass/fail status
};
```

**Output Format**:

- Header with pass/fail message
- Test statistics
- Visible test case results
- Hidden test count (but not details)
- Tips for improvement

#### 2. **ProblemDisplay.js** (UPDATED)

Location: `frontend/src/components/ProblemDisplay.js`

**New Feature**: Test case count display

```jsx
<div className="test-case-info">
  📝 Your solution will be tested against 5 test cases (2 visible, 3 hidden)
</div>
```

**Clean Starter Code**:

- No test code visible
- Only function signature
- One-click load into editor

## 🔧 How It Works

### User Flow

1. **Select Question**
   - User clicks "🎯 Practice Questions"
   - Browses/filters questions
   - Selects a problem

2. **View Problem**
   - Sees description, examples, constraints
   - Sees "5 test cases (2 visible, 3 hidden)"
   - Loads clean starter code

3. **Write Solution**
   - Writes function code only
   - No need to write test code
   - Can test logic manually with "Run Code"

4. **Submit Solution**
   - Clicks "✅ Submit Solution"
   - Backend runs code against ALL test cases
   - Gets instant feedback:
     - ✅ All passed → Problem solved!
     - ❌ Some failed → See which visible tests failed

### Backend Flow

```
User submits code
    ↓
Backend receives: {questionId, language, code}
    ↓
testRunner.runTests() executes:
    1. Wrap user code with test invocation
    2. Execute for each test case
    3. Compare actual vs expected output
    4. Collect results
    ↓
Return formatted results:
    - Visible test details (input, output, pass/fail)
    - Hidden test counts only
    - Overall pass/fail status
```

### Test Execution Example

**User Code (Python)**:

```python
def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
```

**Generated Test Code (Backend)**:

```python
import json
import sys

# User code injected here
def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i

try:
    result = two_sum([2, 7, 11, 15], 9)
    print(json.dumps(result))
except Exception as e:
    print(f"ERROR: {str(e)}", file=sys.stderr)
    sys.exit(1)
```

**Execution**:

- Saved to temp file
- Executed with Python interpreter
- Output captured: `[0, 1]`
- Compared with expected: `[0, 1]`
- Result: ✅ PASS

## 📊 Test Cases Structure

Each question now has 5-10 test cases:

### Example: Two Sum

```javascript
testCases: [
  {
    input: { nums: [2, 7, 11, 15], target: 9 },
    output: [0, 1],
    hidden: false, // ← Shown in examples
  },
  {
    input: { nums: [3, 2, 4], target: 6 },
    output: [1, 2],
    hidden: false, // ← Shown in examples
  },
  {
    input: { nums: [3, 3], target: 6 },
    output: [0, 1],
    hidden: true, // ← HIDDEN - User never sees this
  },
  {
    input: { nums: [-1, -2, -3, -4, -5], target: -8 },
    output: [2, 4],
    hidden: true, // ← HIDDEN - Tests edge cases
  },
  {
    input: { nums: [1, 5, 3, 7, 9, 2], target: 10 },
    output: [0, 4],
    hidden: true, // ← HIDDEN - Tests different inputs
  },
];
```

### Test Case Categories

1. **Visible Tests** (hidden: false)
   - Shown in problem examples
   - User knows the input/output
   - Usually 2-3 basic cases

2. **Hidden Tests** (hidden: true)
   - **Edge Cases**: Empty arrays, single elements, negatives
   - **Performance Tests**: Large inputs
   - **Special Cases**: Duplicates, zeros, boundaries

## 🎓 Benefits Over Old System

| Feature                 | Old System                   | New System (LeetCode-Style) |
| ----------------------- | ---------------------------- | --------------------------- |
| **Test Visibility**     | Test code visible in starter | No test code shown          |
| **User Experience**     | Users run their own tests    | Automatic test validation   |
| **Cheating Prevention** | Users can modify tests       | Tests are server-side only  |
| **Hidden Tests**        | ❌ Not supported             | ✅ Full support             |
| **Test Results**        | Manual verification          | Automatic pass/fail         |
| **Edge Cases**          | User responsibility          | Automatically tested        |
| **LeetCode Feel**       | ❌ Different                 | ✅ Identical experience     |

## 🛠️ Development Guide

### Adding a New Question

1. **Open** `backend/services/questionBank.js`

2. **Add Question Object**:

```javascript
{
  id: uuidv4(),
  title: "Your Problem Title",
  difficulty: "easy", // or "medium", "hard"
  domain: "data-structures", // or "algorithms"
  topics: ["arrays", "hash-table"],
  companies: ["google", "amazon"],
  description: "Problem description...",

  examples: [
    {
      input: 'nums = [1,2,3]',
      output: '6',
      explanation: 'Sum is 1+2+3=6'
    }
  ],

  constraints: [
    "1 <= arr.length <= 1000",
    "Values are integers"
  ],

  starterCode: {
    python: "def solve(arr):\n    pass",
    javascript: "function solve(arr) {\n}",
    java: "class Solution {\n    public int solve(int[] arr) {\n        return 0;\n    }\n}",
    cpp: "int solve(vector<int>& arr) {\n    return 0;\n}"
  },

  testCases: [
    {
      input: {arr: [1, 2, 3]},
      output: 6,
      hidden: false  // Visible
    },
    {
      input: {arr: []},
      output: 0,
      hidden: true   // Hidden edge case
    },
    {
      input: {arr: [-5, -10]},
      output: -15,
      hidden: true   // Hidden negative test
    }
  ],

  functionName: {
    python: "solve",
    javascript: "solve",
    java: "solve",
    cpp: "solve"
  },

  hints: [
    "Consider using iteration",
    "Think about edge cases"
  ],

  timeComplexity: "O(n)",
  spaceComplexity: "O(1)"
}
```

3. **Test Locally**: Restart backend server

### Test Case Guidelines

**✅ DO:**

- Include 5-10 test cases minimum
- Cover edge cases (empty, single element, negatives)
- Mix visible (2-3) and hidden (3-7) tests
- Test boundary conditions
- Include performance tests for larger inputs

**❌ DON'T:**

- Make all tests visible
- Use only trivial test cases
- Forget edge cases
- Use inconsistent function names across languages

## 🐛 Troubleshooting

### Problem: "No test cases available"

**Solution**: Check that `testCases` array exists in question

### Problem: All tests showing as hidden

**Solution**: Set `hidden: false` for 2-3 basic tests

### Problem: Test execution timeout

**Solution**:

- Check for infinite loops
- Optimize algorithm
- Reduce test input size

### Problem: Output mismatch but code is correct

**Solution**:

- Check output format (array vs string)
- Verify return type matches expected
- Check for extra whitespace

### Problem: Function name mismatch error

**Solution**: Ensure `functionName` object has all languages and matches starter code

## 📈 Future Enhancements

### Planned Features

1. **AI-Generated Questions** ✨
   - Use Groq AI to generate new problems
   - Automatic test case generation
   - Difficulty calibration

2. **Test Case Explanations**
   - Show why hidden tests failed (optional)
   - Hint at edge cases without revealing input

3. **Custom Test Cases**
   - Users can add their own tests
   - Validate before submission

4. **Performance Metrics**
   - Time/space complexity analysis
   - Compare with other solutions
   - Leaderboard by efficiency

5. **Test Case Categories**
   - Edge cases, performance tests, stress tests
   - Category-specific feedback

## 🎉 Success Metrics

Track these to measure system effectiveness:

- **Submission Success Rate**: % of submissions passing all tests
- **Hidden Test Failure Rate**: How often users fail hidden tests
- **Average Attempts**: Number of submissions before solving
- **Most Failed Test Cases**: Identify tricky edge cases
- **Time to Solve**: Average time per difficulty level

## 📝 Summary

The new LeetCode-style system provides:
✅ Professional coding interview experience
✅ Hidden test case validation  
✅ Clean, distraction-free code editor
✅ Automatic test execution and validation
✅ Detailed pass/fail feedback
✅ Secure server-side testing
✅ Multi-language support

Users now write **pure function code** without any test boilerplate, exactly like LeetCode!

---

**Status**: ✅ Fully Implemented and Ready
**Test Execution**: Backend (Hidden)
**User Experience**: LeetCode-Identical
**Security**: Test cases never exposed to frontend
