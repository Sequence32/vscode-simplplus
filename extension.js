const vscode = require('vscode');
const cp = require('child_process');
const path = require('path');

let outputChannel;

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    outputChannel = vscode.window.createOutputChannel('SIMPL+ Compiler');
    context.subscriptions.push(outputChannel);

    let disposable = vscode.commands.registerCommand('simplplus.compile', function () {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor found.');
            return;
        }

        const document = editor.document;
        if (document.languageId !== 'simplplus' && !document.fileName.toLowerCase().endsWith('.usp')) {
            vscode.window.showErrorMessage('The active file is not a SIMPL+ module (.usp).');
            return;
        }

        // Save the document before compiling if it's dirty
        if (document.isDirty) {
            document.save().then(() => {
                runCompiler(document.fileName);
            });
        } else {
            runCompiler(document.fileName);
        }
    });

    context.subscriptions.push(disposable);
}

function runCompiler(filePath) {
    const fileName = path.basename(filePath);
    
    outputChannel.show(true);
    outputChannel.clear();
    outputChannel.appendLine(`Compiling ${fileName}...`);
    outputChannel.appendLine(`Path: ${filePath}`);
    outputChannel.appendLine('--------------------------------------------------');

    const compilerPath = "C:\\Program Files (x86)\\Crestron\\Simpl\\Spluscc.exe";
    const command = `"${compilerPath}" /build "${filePath}" /target series3 series4`;
    
    const child = cp.exec(command, { cwd: path.dirname(filePath) }, (error, stdout, stderr) => {
        if (stdout) {
            outputChannel.append(stdout);
        }
        if (stderr) {
            outputChannel.append(stderr);
        }
        
        outputChannel.appendLine('--------------------------------------------------');
        if (error) {
            outputChannel.appendLine(`Compilation process exited with code ${error.code}`);
        } else {
            outputChannel.appendLine('Compilation process finished.');
        }

        // Spluscc.exe sometimes returns non-standard error codes, or returns 0 despite errors.
        // We look at stdout to determine the real success/failure.
        if (stdout && stdout.includes('Total Error(s): ') && !stdout.includes('Total Error(s): 0')) {
            vscode.window.showErrorMessage(`Compilation failed for ${fileName}. Check the output channel.`);
        } else if (error) {
            vscode.window.showErrorMessage(`Compiler error for ${fileName}.`);
        } else {
            vscode.window.showInformationMessage(`Successfully compiled ${fileName}.`);
        }
    });
}

function deactivate() {}

module.exports = {
    activate,
    deactivate
}
