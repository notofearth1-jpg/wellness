import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ICTextInput from "../../../core-component/ICTextInput";
import ICButton from "../../../core-component/ICButton";
import { Form, Formik } from "formik";

import {
  validationSchemaResetPassword,
  initialValuesResetPassword,
  resetPasswordSend,
  IResetPassword,
  IEmailIdViewProps,
} from "./ForgotControllers";
import UseTranslationHook from "../../../hooks/UseTranslationHook";
import { routeLogin } from "../../../routes/RoutePublic";

const ForgetView = ({ emailId, handleSubmit }: IEmailIdViewProps) => {
  const navigate = useNavigate();
  const { t } = UseTranslationHook();

  const handleSubmitPassword = async (values: IResetPassword) => {
    resetPasswordSend(values, navigate, handleSubmit);
  };

  return (
    <Formik
      initialValues={initialValuesResetPassword(emailId)}
      validationSchema={validationSchemaResetPassword}
      onSubmit={handleSubmitPassword}
    >
      {({
        errors,
        touched,
        values,
        isSubmitting,
        handleChange,
        handleBlur,
      }) => (
        <Form className=" ">
          <div className="mx-6 sm:mx-6 md:mx-14 lg:mx-20 xl:mx-24 xxl:mx-28 ">
            <p className="font-bold text-3xl text-gray-700">
              {t("forgot_password")}
            </p>
            <p className="text-start  text-gray-600 pt-6">
              {t("forgot_message")}
            </p>
            <div className="py-5">
              <ICTextInput
                required
                label={t("email")}
                containerClassName="p-2.5"
                name="email"
                type="text"
                placeholder="Your Email"
                value={values.email}
                onChange={handleChange}
                onBlur={handleBlur}
                errorMessage={touched.email && errors.email && errors.email}
              />
            </div>

            <div className=" items-center justify-center">
              <ICButton className="w-full" type="submit">
                {t("send")}
              </ICButton>
            </div>
            <div className="flex justify-center items-center my-2">
              <Link
                to={"/" + routeLogin.login}
                className="flex  align-baseline font-bold text-sm text-blue-500 hover:text-blue-600 py-4"
              >
                <img
                  width="20"
                  height="20"
                  src="https://img.icons8.com/ios-filled/50/3f83f8/long-arrow-left.png"
                  alt="long-arrow-left"
                />{" "}
                &nbsp;{t("back_to_log_in")}
              </Link>
            </div>
          </div>
        </Form>
      )}
    </Formik>
  );
};

export default ForgetView;
