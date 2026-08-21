/**
 * src/main.jsx
 * Entrypoint mounting the Checkers React App to the DOM.
 */

const { createRoot } = ReactDOM;

const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(<window.App />);
}
