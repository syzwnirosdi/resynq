import {
  createContext,
  useContext,
  useState,
} from "react";


const RegistrationContext =
  createContext(null);


const initialRegistrationData = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  preferredLanguage: "EN",
  agreedToTerms: false,
  school: null,
};


export function RegistrationProvider({
  children,
}) {
  const [
    registrationData,
    setRegistrationData,
  ] = useState(
    initialRegistrationData
  );



  const updateRegistrationData = (
    newData
  ) => {
    setRegistrationData(
      (previous) => ({
        ...previous,
        ...newData,
      })
    );
  };



  const setSelectedSchool = (
    school
  ) => {
    setRegistrationData(
      (previous) => ({
        ...previous,
        school,
      })
    );
  };


  /* =========================================================
     CLEAR AFTER SUCCESSFUL REGISTRATION
     ========================================================= */

  const clearRegistrationData =
    () => {
      setRegistrationData({
        fullName: "",
        email: "",
        password: "",
        confirmPassword: "",
        preferredLanguage: "EN",
        agreedToTerms: false,
        school: null,
      });
    };


  const hasAccountDetails =
    Boolean(
      registrationData.fullName &&
      registrationData.email &&
      registrationData.password &&
      registrationData.confirmPassword
    );


  return (
    <RegistrationContext.Provider
      value={{
        registrationData,
        updateRegistrationData,
        setSelectedSchool,
        clearRegistrationData,
        hasAccountDetails,
      }}
    >
      {children}
    </RegistrationContext.Provider>
  );
}


export function useRegistration() {
  const context =
    useContext(
      RegistrationContext
    );


  if (!context) {
    throw new Error(
      "useRegistration must be used inside RegistrationProvider."
    );
  }


  return context;
}