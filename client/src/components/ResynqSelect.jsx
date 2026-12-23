import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";


function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}


function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}


function ResynqSelect({
  value,
  onChange,
  options,
  placeholder,
  icon,
  ariaLabel,
}) {
  const rootRef =
    useRef(null);

  const menuId =
    useId();


  const [
    isOpen,
    setIsOpen,
  ] =
    useState(false);


  const [
    highlightedIndex,
    setHighlightedIndex,
  ] =
    useState(-1);


  const selectedOption =
    options.find(
      (option) =>
        option.value === value
    ) || null;


  useEffect(() => {
    const handleOutsideClick =
      (event) => {
        if (
          rootRef.current &&
          !rootRef.current.contains(
            event.target
          )
        ) {
          setIsOpen(false);
          setHighlightedIndex(-1);
        }
      };


    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );


    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);


  const openMenu = () => {
    const selectedIndex =
      options.findIndex(
        (option) =>
          option.value === value
      );


    setHighlightedIndex(
      selectedIndex >= 0
        ? selectedIndex
        : 0
    );

    setIsOpen(true);
  };


  const chooseOption =
    (option) => {
      onChange(
        option.value
      );

      setIsOpen(false);
      setHighlightedIndex(-1);
    };


  const handleKeyDown =
    (event) => {
      if (
        event.key === "Escape"
      ) {
        setIsOpen(false);
        setHighlightedIndex(-1);

        return;
      }


      if (
        event.key === "ArrowDown"
      ) {
        event.preventDefault();


        if (!isOpen) {
          openMenu();
          return;
        }


        setHighlightedIndex(
          (current) =>
            Math.min(
              current + 1,
              options.length - 1
            )
        );

        return;
      }


      if (
        event.key === "ArrowUp"
      ) {
        event.preventDefault();


        if (!isOpen) {
          openMenu();
          return;
        }


        setHighlightedIndex(
          (current) =>
            Math.max(
              current - 1,
              0
            )
        );

        return;
      }


      if (
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();


        if (!isOpen) {
          openMenu();
          return;
        }


        const target =
          options[
            highlightedIndex
          ];


        if (target) {
          chooseOption(
            target
          );
        }
      }
    };


  return (
    <div
      ref={
        rootRef
      }
      className={[
        "resynq-select",
        isOpen
          ? "is-open"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >

      <button
        type="button"
        className="resynq-select-trigger"
        aria-label={
          ariaLabel
        }
        aria-haspopup="listbox"
        aria-expanded={
          isOpen
        }
        aria-controls={
          menuId
        }
        onKeyDown={
          handleKeyDown
        }
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
            setHighlightedIndex(-1);
          } else {
            openMenu();
          }
        }}
      >

        <span className="resynq-select-leading">
          {icon}
        </span>


        <span
          className={[
            "resynq-select-value",

            selectedOption
              ? "has-value"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {
            selectedOption?.label ||
            placeholder
          }
        </span>


        <span className="resynq-select-chevron">
          <ChevronIcon />
        </span>

      </button>


      {
        isOpen && (

          <div
            id={
              menuId
            }
            role="listbox"
            className="resynq-select-menu"
          >

            <div className="resynq-select-menu-inner">

              {
                options.map(
                  (
                    option,
                    index
                  ) => {

                    const selected =
                      option.value ===
                      value;


                    const highlighted =
                      highlightedIndex ===
                      index;


                    return (
                      <button
                        key={
                          option.value
                        }
                        type="button"
                        role="option"
                        aria-selected={
                          selected
                        }
                        className={[
                          "resynq-select-option",

                          selected
                            ? "is-selected"
                            : "",

                          highlighted
                            ? "is-highlighted"
                            : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        onMouseEnter={() =>
                          setHighlightedIndex(
                            index
                          )
                        }
                        onClick={() =>
                          chooseOption(
                            option
                          )
                        }
                      >

                        <span className="resynq-select-option-copy">

                          {
                            option.icon && (

                              <span className="resynq-select-option-icon">

                                {
                                  option.icon
                                }

                              </span>

                            )
                          }


                          <span>
                            {
                              option.label
                            }
                          </span>

                        </span>


                        <span className="resynq-select-option-check">

                          {
                            selected && (
                              <CheckIcon />
                            )
                          }

                        </span>

                      </button>
                    );
                  }
                )
              }

            </div>

          </div>

        )
      }

    </div>
  );
}


export default ResynqSelect;