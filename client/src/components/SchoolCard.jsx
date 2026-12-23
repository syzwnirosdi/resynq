export default function SchoolCard({
  school,
  icon,
  selected = false,
  selectedLabel = "Selected",
  onSelect,
}) {
  return (
    <button
      type="button"
      className={
        selected
          ? "school-card school-card-selected"
          : "school-card"
      }
      onClick={() =>
        onSelect?.(school)
      }
      aria-pressed={
        selected
      }
    >

      <span className="school-card-radio">
        <span />
      </span>


      <span className="school-card-icon">

        <img
          src={icon}
          alt=""
          draggable="false"
        />

      </span>


      <span className="school-card-content">

        <strong>
          {school.name}
        </strong>


        <span className="school-card-meta">

          {school.code && (
            <span>
              {school.code}
            </span>
          )}


          {school.code &&
            school.district && (
              <i />
            )}


          <span>
            {school.district ||
              "PPD Besut"}
          </span>

        </span>

      </span>


      {selected ? (

        <span className="school-card-selected-label">

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m5 12 4 4L19 6" />
          </svg>

          {selectedLabel}

        </span>

      ) : (

        <span className="school-card-arrow">

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>

        </span>

      )}

    </button>
  );
}