import React from "react";
import { useNavigate } from "react-router-dom";
import { routeLogin } from "../../../routes/RoutePublic";
import UseTranslationHook from "../../../hooks/UseTranslationHook";
import { routeAdmin, routeMaster } from "../../../routes/RouteHome";

const PageNotFound = () => {
  const navigate = useNavigate();
  const { t } = UseTranslationHook();

  return (
    <>
      <div className="h-screen flex items-center justify-center flex-col">
        <h1 className="main-not-found">{t("404")}</h1>
        <div className="cloak__wrapper">
          <div className="cloak__container">
            <div className="cloak"></div>
          </div>
        </div>
        <div className="info">
          <h2>{t("not_find_page")}</h2>
          <p>{t("page_not_exist")}</p>
          <button
            className="cursor typo-btn-primary"
            onClick={() => {
              navigate(routeAdmin.admin + "/" + routeMaster.dashboard);
            }}
          >
            {t("home")}
          </button>
        </div>
      </div>
    </>
  );
};

export default PageNotFound;
