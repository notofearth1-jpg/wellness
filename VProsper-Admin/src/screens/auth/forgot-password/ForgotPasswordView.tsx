import React, { useState } from "react";
import { FORGOT_PASSWORD_FLOWSTATUS } from "../../../utils/AppEnumerations";
import ForgetView from "./ForgotView";
// import OTPVerifyView from '../otp-verify/OtpVerify';
import ResetPassword from "../reset-password/ResetPassword";
const ForgotPasswordView = () => {
  const [currentPage, setCurrentPage] = useState(
    FORGOT_PASSWORD_FLOWSTATUS.EmailId
  );
  const [emailId, setEmailId] = useState("");
  return (
    <div className="px-0 mx-0">
      <div className="grid grid-cols-12">
        <div className="col-span-12 hidden lg:flex md:col-span-6 lg:col-span-7 xl:col-span-8 h-screen w-full bg-image bg-cover  items-center justify-center"></div>
        <div className="col-span-12   lg:col-span-5 xl:col-span-4 h-screen flex items-center justify-center bg-[#efefef85] landscape:h-full">
          {/* <div className=" landscape:h-full"> */}
          {currentPage === FORGOT_PASSWORD_FLOWSTATUS.EmailId && (
            <ForgetView
              emailId={emailId}
              handleSubmit={(number: string) => {
                setCurrentPage(FORGOT_PASSWORD_FLOWSTATUS.OTP);
                setEmailId(number);
              }}
            />
          )}
          {/* {currentPage === FORGOT_PASSWORD_FLOWSTATUS.OTP && (
            <OTPVerifyView
              handleSubmit={(status: boolean) => {
                setCurrentPage(
                  status
                    ? FORGOT_PASSWORD_FLOWSTATUS.SetPassword
                    : FORGOT_PASSWORD_FLOWSTATUS.EmailId
                );
              }}
            />
          )}
          {currentPage === FORGOT_PASSWORD_FLOWSTATUS.SetPassword && (
            <ResetPassword />
          )} */}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordView;
