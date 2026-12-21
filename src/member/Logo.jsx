import { Link } from 'react-router-dom';

export default function Logo() {
  return (
    <Link to="/dashboard" className="tw-logo" aria-label="TechWiz dashboard">
      TECH<span className="tw-logo-wiz">WIZ</span>
      <span className="tw-logo-dot">.</span>
    </Link>
  );
}
