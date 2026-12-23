const steps = [
  {
    number: 1,
    EN: "Create Account",
    BM: "Cipta Akaun",
  },
  {
    number: 2,
    EN: "Select School",
    BM: "Pilih Sekolah",
  },
  {
    number: 3,
    EN: "Complete",
    BM: "Selesai",
  },
];


function StepIndicator({
  currentStep = 1,
  language = "EN",
}) {
  return (
    <div className="resynq-stepper">

      {steps.map(
        (step, index) => {
          const completed =
            step.number <
            currentStep;

          const active =
            step.number ===
            currentStep;


          return (
            <div
              className="resynq-step-wrapper"
              key={
                step.number
              }
            >

              <div
                className={[
                  "resynq-step-item",

                  active
                    ? "is-active"
                    : "",

                  completed
                    ? "is-completed"
                    : "",
                ]
                  .filter(
                    Boolean
                  )
                  .join(" ")}
              >

                <div className="resynq-step-circle-shell">

                  <div
                    className={[
                      "resynq-step-circle",

                      active
                        ? "active"
                        : "",

                      completed
                        ? "completed"
                        : "",
                    ]
                      .filter(
                        Boolean
                      )
                      .join(" ")}
                  >

                    <span className="resynq-step-shine" />


                    {completed ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    ) : (
                      <span className="resynq-step-number">
                        {
                          step.number
                        }
                      </span>
                    )}

                  </div>

                </div>


                <span
                  className={[
                    "resynq-step-label",

                    active
                      ? "active"
                      : "",

                    completed
                      ? "completed"
                      : "",
                  ]
                    .filter(
                      Boolean
                    )
                    .join(" ")}
                >
                  {step[
                    language
                  ] ||
                    step.EN}
                </span>

              </div>


              {index <
                steps.length -
                  1 && (
                <div
                  className={[
                    "resynq-step-line",

                    completed
                      ? "completed"
                      : "",
                  ]
                    .filter(
                      Boolean
                    )
                    .join(" ")}
                >
                  <span />
                </div>
              )}

            </div>
          );
        }
      )}

    </div>
  );
}


export default StepIndicator;