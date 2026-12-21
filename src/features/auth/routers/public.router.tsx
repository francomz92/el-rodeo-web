import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

const LoginPage = lazy(() => import("../pages/logIn"))
const ForgotPasswordPage = lazy(() => import("../pages/forgotPassword"))
const ResetPasswordPage = lazy(() => import("../pages/resetPassword"))


const publicRouter: RouteObject[] = [
    {
        path: "login",
        element: <LoginPage />,
    },
    {
        path: "forgot-password",
        element: <ForgotPasswordPage />,
    },
    {
        path: "reset-password",
        element: <ResetPasswordPage />,
    }
];

export default publicRouter;
