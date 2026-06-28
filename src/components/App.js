import React from 'react';
import { useSelector } from 'react-redux';
import RoleSwitcher from './Auth/RoleSwitcher';
import DataGrid from './Grid/DataGrid';
import DocumentWorkspace from './Document/DocumentWorkspace';

// Top-level shell. A claim selection toggles between the grid view and the
// document workspace, mirroring the "row -> workspace" transition requirement.
export default function App() {
  const selectedId = useSelector((s) => s.records.selectedId);
  const docStatus = useSelector((s) => s.documents.status);
  const inWorkspace = selectedId && docStatus !== 'idle';

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__brand">
          <span className="app__logo">ABC</span>
          <div>
            <h1>Claims Workbench</h1>
            <p className="app__subtitle">Insurance risk &amp; claims adjudication</p>
          </div>
        </div>
        <RoleSwitcher />
      </header>

      <main className="app__main">
        {inWorkspace ? <DocumentWorkspace /> : <DataGrid />}
      </main>

      <footer className="app__footer">
        <span className="muted">
          Prototype · mocked APIs · 20,000 claims · documents stream on demand
        </span>
      </footer>
    </div>
  );
}
