import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const frontendDir = fileURLToPath(new URL('../', import.meta.url));
const reportDir = fileURLToPath(new URL('../../../../../_doc/generated/frontend/', import.meta.url)
);
const npmExecPath = process.env.npm_execpath;

if (!npmExecPath) {
    console.error('Audit failed: Run this script using npm run security:audit.');
    process.exit(1);
}

/**
 * Runs an npm script from the frontend directory.
 *
 * @param {string} script The npm script name.
 * @returns {number} The exit status, or 1 if the process could not complete.
 */
function run(script) {
    const result = spawnSync(
        process.execPath,
        [npmExecPath, 'run', script],
        { cwd: frontendDir, stdio: 'inherit' }
    );

    if (result.error) {
        console.error(`Failed to run ${script}:`, result.error.message);
    } else if (result.signal) {
        console.error(`Script ${script} terminated by signal ${result.signal}.`);
    }

    return result.status ?? 1;
}

// Remove previous reports
rmSync(`${reportDir}/audit.json`, { force: true });
rmSync(`${reportDir}/audit.html`, { force: true });

// Run security audit
const auditStatus = run('security:audit:json');

// Verify that the audit produced a valid report
try {
    const report = JSON.parse(readFileSync(`${reportDir}/audit.json`, 'utf8'));

    if (report.error || !report.metadata?.vulnerabilities) {
        throw new Error('Invalid npm audit report.');
    }
} catch (error) {
    console.error('Audit failed:', error.message);
    process.exit(1);
}

// Generate HTML report
const htmlStatus = run('security:audit:html');

// Preserve the original audit exit code
process.exitCode = auditStatus || htmlStatus;
