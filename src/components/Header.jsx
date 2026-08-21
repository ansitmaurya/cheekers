/**
 * src/components/Header.jsx
 * Top navigation bar with branding, mode tabs, theme switcher, and action modals.
 */

const { useState, useEffect, useRef } = React;

export function Header({
    gameMode = 'pve',
    onSelectMode,
    currentTheme = 'midnight',
    onSelectTheme,
    soundEnabled = true,
    onToggleSound,
    onOpenRules,
    onOpenSettings
}) {
    const [themeMenuOpen, setThemeMenuOpen] = useState(false);
    const themeWrapperRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(e) {
            if (themeWrapperRef.current && !themeWrapperRef.current.contains(e.target)) {
                setThemeMenuOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const themes = [
        { id: 'midnight', name: 'Midnight Onyx', dotClass: 'dot-midnight' },
        { id: 'mahogany', name: 'Royal Mahogany', dotClass: 'dot-mahogany' },
        { id: 'emerald', name: 'Emerald Arena', dotClass: 'dot-emerald' },
        { id: 'synthwave', name: 'Cyber Neon', dotClass: 'dot-synthwave' }
    ];

    return (
        <header className="app-header glass-card">
            <div className="brand-section">
                <div className="crown-icon-badge">
                    <i className="fa-solid fa-chess-queen"></i>
                </div>
                <div className="brand-text">
                    <h1 className="brand-title">CHECKER<span>BY ANSIT</span></h1>
                    <p className="brand-tagline">Crafted by Ansit &bull; AI Powered &bull; Multi-Jump</p>
                </div>
            </div>

            {/* Quick Game Mode Tabs */}
            <div className="mode-tabs-container" id="quick-mode-tabs">
                <button
                    className={`mode-tab ${gameMode === 'pve' ? 'active' : ''}`}
                    data-mode="pve"
                    onClick={() => onSelectMode('pve')}
                    id="tab-pve"
                >
                    <i className="fa-solid fa-robot"></i>
                    <span>vs AI Bot</span>
                </button>
                <button
                    className={`mode-tab ${gameMode === 'pvp' ? 'active' : ''}`}
                    data-mode="pvp"
                    onClick={() => onSelectMode('pvp')}
                    id="tab-pvp"
                >
                    <i className="fa-solid fa-user-group"></i>
                    <span>Local 2-Player</span>
                </button>
                <button
                    className={`mode-tab ${gameMode === 'eve' ? 'active' : ''}`}
                    data-mode="eve"
                    onClick={() => onSelectMode('eve')}
                    id="tab-eve"
                >
                    <i className="fa-solid fa-bolt"></i>
                    <span>AI vs AI</span>
                </button>
            </div>

            {/* Header Actions */}
            <div className="header-actions">
                {/* Theme Selector Dropdown */}
                <div className="theme-selector-wrapper" ref={themeWrapperRef}>
                    <button
                        id="btn-theme"
                        className="icon-btn tooltip"
                        data-tooltip="Change Theme"
                        onClick={() => setThemeMenuOpen(!themeMenuOpen)}
                        aria-label="Change Theme"
                    >
                        <i className="fa-solid fa-palette"></i>
                    </button>
                    <div id="theme-menu" className={`dropdown-menu glass-card ${themeMenuOpen ? 'open' : ''}`}>
                        {themes.map(t => (
                            <button
                                key={t.id}
                                className={`theme-option ${currentTheme === t.id ? 'active' : ''}`}
                                onClick={() => {
                                    onSelectTheme(t.id);
                                    setThemeMenuOpen(false);
                                }}
                            >
                                <span className={`theme-dot ${t.dotClass}`}></span>
                                {t.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Sound Toggle */}
                <button
                    id="btn-sound"
                    className="icon-btn tooltip"
                    data-tooltip={soundEnabled ? "Mute Audio" : "Unmute Audio"}
                    onClick={onToggleSound}
                    aria-label="Toggle Sound"
                >
                    <i className={`fa-solid ${soundEnabled ? 'fa-volume-high' : 'fa-volume-xmark'}`}></i>
                </button>

                {/* Rules / Guide Modal Trigger */}
                <button
                    id="btn-rules"
                    className="icon-btn tooltip"
                    data-tooltip="Game Rules"
                    onClick={onOpenRules}
                    aria-label="Game Rules"
                >
                    <i className="fa-solid fa-circle-question"></i>
                </button>

                {/* Custom Game Setup Button */}
                <button
                    id="btn-open-settings"
                    className="btn btn-primary glow-button"
                    onClick={onOpenSettings}
                >
                    <i className="fa-solid fa-gear"></i>
                    <span>Custom Game</span>
                </button>
            </div>
        </header>
    );
}

if (typeof window !== 'undefined') {
    window.Header = Header;
}
