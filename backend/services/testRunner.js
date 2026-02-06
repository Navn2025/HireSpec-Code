const {exec}=require('child_process');
const fs=require('fs').promises;
const path=require('path');
const {v4: uuidv4}=require('uuid');

/**
 * Test Runner Service
 * Runs user code against hidden test cases (LeetCode-style)
 */
class TestRunner
{
    constructor()
    {
        this.tempDir=path.join(__dirname, '..', 'temp');
        this.initTempDir();
    }

    async initTempDir()
    {
        try
        {
            await fs.mkdir(this.tempDir, {recursive: true});
        } catch (error)
        {
            console.error('Failed to create temp directory:', error);
        }
    }

    /**
     * Run user code against all test cases
     */
    async runTests(code, language, testCases, functionName)
    {
        const results={
            totalTests: testCases.length,
            passedTests: 0,
            failedTests: 0,
            hiddenPassed: 0,
            hiddenTotal: testCases.filter(tc => tc.hidden).length,
            testResults: [],
            allPassed: false,
            error: null
        };

        try
        {
            for (let i=0;i<testCases.length;i++)
            {
                const testCase=testCases[i];
                const result=await this.runSingleTest(code, language, testCase, functionName);

                results.testResults.push({
                    caseNumber: i+1,
                    hidden: testCase.hidden,
                    passed: result.passed,
                    input: testCase.hidden? 'Hidden':testCase.input,
                    expectedOutput: testCase.hidden? 'Hidden':testCase.output,
                    actualOutput: result.output,
                    error: result.error,
                    executionTime: result.executionTime
                });

                if (result.passed)
                {
                    results.passedTests++;
                    if (testCase.hidden) results.hiddenPassed++;
                } else
                {
                    results.failedTests++;
                }
            }

            results.allPassed=(results.passedTests===results.totalTests);
        } catch (error)
        {
            results.error=error.message;
        }

        return results;
    }

    /**
     * Run code against a single test case
     */
    async runSingleTest(code, language, testCase, functionName)
    {
        const startTime=Date.now();

        try
        {
            const testCode=this.generateTestCode(code, language, testCase, functionName);
            const result=await this.executeCode(testCode, language);

            const executionTime=Date.now()-startTime;

            if (result.error)
            {
                return {
                    passed: false,
                    output: null,
                    error: result.error,
                    executionTime
                };
            }

            const passed=this.compareOutputs(result.output, testCase.output, language);

            return {
                passed,
                output: result.output,
                error: null,
                executionTime
            };
        } catch (error)
        {
            return {
                passed: false,
                output: null,
                error: error.message,
                executionTime: Date.now()-startTime
            };
        }
    }

    /**
     * Extract the actual function name from the user's code
     */
    extractFunctionName(userCode, language)
    {
        let match;
        switch (language)
        {
            case 'python':
                // Match the first top-level def (not indented)
                match=userCode.match(/^def\s+([a-zA-Z_]\w*)\s*\(/m);
                return match? match[1]:null;
            case 'javascript':
                // Match function declaration or const/let/var arrow/function
                match=userCode.match(/(?:function\s+([a-zA-Z_]\w*)\s*\(|(?:const|let|var)\s+([a-zA-Z_]\w*)\s*=\s*(?:function|\())/m);
                return match? (match[1]||match[2]):null;
            case 'java':
                // Match public method in Solution class
                match=userCode.match(/public\s+\S+\s+([a-zA-Z_]\w*)\s*\(/m);
                return match? match[1]:null;
            case 'cpp':
                // Match function before main
                match=userCode.match(/(?:int|void|bool|string|vector\s*<[^>]+>|auto)\s+([a-zA-Z_]\w*)\s*\(/m);
                return match? match[1]:null;
            default:
                return null;
        }
    }

    /**
     * Generate test code that calls the user's function
     */
    generateTestCode(userCode, language, testCase, functionName)
    {
        // Try to detect the actual function name from user code
        // Fall back to the stored functionName if detection fails
        const expectedName=functionName[language];
        const detectedName=this.extractFunctionName(userCode, language);
        const fname=detectedName||expectedName;

        switch (language)
        {
            case 'python':
                return this.generatePythonTest(userCode, testCase, fname);
            case 'javascript':
                return this.generateJavaScriptTest(userCode, testCase, fname);
            case 'java':
                return this.generateJavaTest(userCode, testCase, fname);
            case 'cpp':
                return this.generateCppTest(userCode, testCase, fname);
            default:
                throw new Error(`Unsupported language: ${language}`);
        }
    }

    generatePythonTest(userCode, testCase, functionName)
    {
        const inputArgs=this.formatPythonArgs(testCase.input);

        return `import json
import sys

${userCode}

try:
    result = ${functionName}(${inputArgs})
    print(json.dumps(result))
except Exception as e:
    print(f"ERROR: {str(e)}", file=sys.stderr)
    sys.exit(1)
`;
    }

    generateJavaScriptTest(userCode, testCase, functionName)
    {
        const inputArgs=this.formatJavaScriptArgs(testCase.input);

        return `${userCode}

try {
    const result = ${functionName}(${inputArgs});
    console.log(JSON.stringify(result));
} catch (error) {
    console.error('ERROR: ' + error.message);
    process.exit(1);
}
`;
    }

    generateJavaTest(userCode, testCase, functionName)
    {
        const inputArgs=this.formatJavaArgs(testCase.input);
        const methodCall=this.generateJavaMethodCall(functionName, inputArgs, testCase);

        return `import java.util.*;

${userCode}

class Main {
    public static void main(String[] args) {
        try {
            Solution sol = new Solution();
            ${methodCall}
        } catch (Exception e) {
            System.err.println("ERROR: " + e.getMessage());
            System.exit(1);
        }
    }
}
`;
    }

    generateCppTest(userCode, testCase, functionName)
    {
        const inputSetup=this.formatCppArgs(testCase.input);
        const methodCall=this.generateCppMethodCall(functionName, testCase);

        return `#include <iostream>
#include <vector>
#include <string>
using namespace std;

${userCode}

int main() {
    try {
        ${inputSetup}
        ${methodCall}
    } catch (const exception& e) {
        cerr << "ERROR: " << e.what() << endl;
        return 1;
    }
    return 0;
}
`;
    }

    formatPythonArgs(input)
    {
        // Handle raw string args (from AI questions)
        if (input && input.__raw) {
            return input.__raw;
        }
        // Handle string input directly
        if (typeof input === 'string') {
            return input;
        }
        // Handle array input
        if (Array.isArray(input)) {
            return input.map(v => JSON.stringify(v)).join(', ');
        }
        // Handle object input (standard format)
        const args=[];
        for (const [key, value] of Object.entries(input))
        {
            args.push(JSON.stringify(value));
        }
        return args.join(', ');
    }

    formatJavaScriptArgs(input)
    {
        // Handle raw string args (from AI questions)
        if (input && input.__raw) {
            return input.__raw;
        }
        // Handle string input directly
        if (typeof input === 'string') {
            return input;
        }
        // Handle array input
        if (Array.isArray(input)) {
            return input.map(v => JSON.stringify(v)).join(', ');
        }
        // Handle object input (standard format)
        const args=[];
        for (const [key, value] of Object.entries(input))
        {
            args.push(JSON.stringify(value));
        }
        return args.join(', ');
    }

    formatJavaArgs(input)
    {
        // Returns object with formatted setup code
        const args={};
        let setupCode='';

        for (const [key, value] of Object.entries(input))
        {
            if (Array.isArray(value))
            {
                if (typeof value[0]==='number')
                {
                    setupCode+=`int[] ${key} = {${value.join(', ')}};\n            `;
                    args[key]=key;
                } else if (typeof value[0]==='string')
                {
                    const formatted=value.map(v => `"${v}"`).join(', ');
                    setupCode+=`String[] ${key} = {${formatted}};\n            `;
                    args[key]=key;
                }
            } else if (typeof value==='string')
            {
                setupCode+=`String ${key} = "${value}";\n            `;
                args[key]=key;
            } else
            {
                setupCode+=`int ${key} = ${value};\n            `;
                args[key]=key;
            }
        }

        return {setup: setupCode, args};
    }

    generateJavaMethodCall(functionName, argsObj, testCase)
    {
        const argsList=Object.values(argsObj.args).join(', ');
        const output=testCase.output;

        if (Array.isArray(output))
        {
            return `${argsObj.setup}int[] result = sol.${functionName}(${argsList});
            System.out.println(Arrays.toString(result));`;
        } else if (typeof output==='boolean')
        {
            return `${argsObj.setup}boolean result = sol.${functionName}(${argsList});
            System.out.println(result);`;
        } else if (typeof output==='string')
        {
            return `${argsObj.setup}String result = sol.${functionName}(${argsList});
            System.out.println(result);`;
        } else
        {
            return `${argsObj.setup}int result = sol.${functionName}(${argsList});
            System.out.println(result);`;
        }
    }

    formatCppArgs(input)
    {
        let setupCode='';

        for (const [key, value] of Object.entries(input))
        {
            if (Array.isArray(value))
            {
                if (typeof value[0]==='number')
                {
                    setupCode+=`vector<int> ${key} = {${value.join(', ')}};\n        `;
                }
            } else if (typeof value==='string')
            {
                setupCode+=`string ${key} = "${value}";\n        `;
            } else
            {
                setupCode+=`int ${key} = ${value};\n        `;
            }
        }

        return setupCode;
    }

    generateCppMethodCall(functionName, testCase)
    {
        const argsList=Object.keys(testCase.input).join(', ');
        const output=testCase.output;

        if (Array.isArray(output))
        {
            return `auto result = ${functionName}(${argsList});
        cout << "[";
        for (size_t i = 0; i < result.size(); i++) {
            cout << result[i];
            if (i < result.size() - 1) cout << ", ";
        }
        cout << "]" << endl;`;
        } else if (typeof output==='boolean')
        {
            return `bool result = ${functionName}(${argsList});
        cout << (result ? "true" : "false") << endl;`;
        } else if (typeof output==='string')
        {
            return `string result = ${functionName}(${argsList});
        cout << result << endl;`;
        } else
        {
            return `int result = ${functionName}(${argsList});
        cout << result << endl;`;
        }
    }

    /**
     * Execute code and capture output
     */
    async executeCode(code, language)
    {
        const fileId=uuidv4();
        let filePath, command;

        try
        {
            switch (language)
            {
                case 'python':
                    filePath=path.join(this.tempDir, `${fileId}.py`);
                    await fs.writeFile(filePath, code);
                    command=`python "${filePath}"`;
                    break;

                case 'javascript':
                    filePath=path.join(this.tempDir, `${fileId}.js`);
                    await fs.writeFile(filePath, code);
                    command=`node "${filePath}"`;
                    break;

                case 'java':
                    filePath=path.join(this.tempDir, `Main.java`);
                    await fs.writeFile(filePath, code);
                    command=`cd "${this.tempDir}" && javac Main.java && java Main`;
                    break;

                case 'cpp':
                    filePath=path.join(this.tempDir, `${fileId}.cpp`);
                    const exePath=path.join(this.tempDir, `${fileId}.exe`);
                    await fs.writeFile(filePath, code);
                    command=`g++ "${filePath}" -o "${exePath}" && "${exePath}"`;
                    break;

                default:
                    throw new Error(`Unsupported language: ${language}`);
            }

            return await this.runCommand(command);
        } finally
        {
            // Cleanup
            try
            {
                if (filePath) await fs.unlink(filePath).catch(() => {});
                if (language==='cpp')
                {
                    const exePath=path.join(this.tempDir, `${fileId}.exe`);
                    await fs.unlink(exePath).catch(() => {});
                }
                if (language==='java')
                {
                    await fs.unlink(path.join(this.tempDir, 'Main.class')).catch(() => {});
                    await fs.unlink(path.join(this.tempDir, 'Solution.class')).catch(() => {});
                }
            } catch (error)
            {
                // Ignore cleanup errors
            }
        }
    }

    runCommand(command)
    {
        return new Promise((resolve) =>
        {
            exec(command, {timeout: 5000, maxBuffer: 512*1024}, (error, stdout, stderr) =>
            {
                if (error)
                {
                    resolve({
                        output: null,
                        error: stderr||error.message
                    });
                } else
                {
                    resolve({
                        output: stdout.trim(),
                        error: null
                    });
                }
            });
        });
    }

    /**
     * Compare actual output with expected output
     */
    /**
     * Parse a value (string or other) into its proper JS type
     */
    parseValue(val)
    {
        if (val===null||val===undefined) return val;

        // Already a non-string type, return as-is
        if (typeof val!=='string') return val;

        const trimmed=val.trim();

        // Boolean
        if (trimmed==='true') return true;
        if (trimmed==='false') return false;

        // Try JSON parse for any value that looks like JSON
        // This handles arrays, objects, quoted strings, and numbers
        try { return JSON.parse(trimmed); } catch (e) {}

        // Plain string fallback (not JSON-encoded)
        return val;
    }

    compareOutputs(actual, expected, language)
    {
        if (!actual) return false;

        try
        {
            // Parse actual output
            let actualParsed;

            if (language==='java'&&actual.includes('['))
            {
                actualParsed=JSON.parse(actual.replace(/\s/g, ''));
            } else
            {
                actualParsed=this.parseValue(actual);
            }

            // Also normalize expected (AI-generated test cases may store arrays/numbers as strings)
            let expectedParsed=this.parseValue(expected);

            // Deep comparison
            return JSON.stringify(actualParsed)===JSON.stringify(expectedParsed);
        } catch (error)
        {
            // Fallback to string comparison
            return actual.trim()===String(expected).trim();
        }
    }
}

module.exports=new TestRunner();
