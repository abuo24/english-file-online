import { Link } from 'react-router-dom';
import { Empty } from '../components/ui.jsx';

export default function NotFound() {
  return (
    <div className="card">
      <Empty icon="🧭">
        <p>Page not found.</p>
        <Link className="btn" to="/">Home</Link>
      </Empty>
    </div>
  );
}
