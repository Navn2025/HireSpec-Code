import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Suppress ResizeObserver loop errors (benign, caused by Monaco Editor)
// Must use capturing phase to intercept before React's error overlay
window.addEventListener('error', (e) =>
{
    if (e.message&&e.message.includes('ResizeObserver loop'))
    {
        e.stopImmediatePropagation();
        e.stopPropagation();
        e.preventDefault();
    }
}, true);

const origError=window.onerror;
window.onerror=(msg, ...args) =>
{
    if (msg&&typeof msg==='string'&&msg.includes('ResizeObserver loop'))
    {
        return true;
    }
    if (origError) return origError(msg, ...args);
};

// Also suppress via ResizeObserver itself if available
const _ResizeObserver=window.ResizeObserver;
window.ResizeObserver=class extends _ResizeObserver
{
    constructor(callback)
    {
        super((entries, observer) =>
        {
            // Wrap in requestAnimationFrame to avoid the loop error
            window.requestAnimationFrame(() =>
            {
                callback(entries, observer);
            });
        });
    }
};

const root=ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
