import './App.css';
import { JobDetail } from './components/JobDetail';
import { JobForm } from './components/JobForm';
import { JobList } from './components/JobList';

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Проверка списка URL</h1>
        <p className="muted">Асинхронная проверка доступности URL по HTTP HEAD-запросу</p>
      </header>
      <div className="app-body">
        <aside className="app-sidebar">
          <JobForm />
          <JobList />
        </aside>
        <main className="app-main">
          <JobDetail />
        </main>
      </div>
    </div>
  );
}

export default App;
