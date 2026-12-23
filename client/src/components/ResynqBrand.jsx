import { Link } from "react-router-dom";

import resynqMark from "../assets/resynq-mark.png";

function ResynqBrand({ to = "/", className = "" }) {
  return (
    <Link
      to={to}
      className={`resynq-brand ${className}`.trim()}
      aria-label="RESYNQ home"
    >
      <img
        src={resynqMark}
        alt=""
        className="resynq-brand__logo"
        draggable="false"
      />

      <span className="resynq-brand__name">
        RESYNQ
      </span>
    </Link>
  );
}

export default ResynqBrand;
