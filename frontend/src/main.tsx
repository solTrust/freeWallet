import React from "react";
import ReactDOM from "react-dom/client";
import { WagmiProvider } from "wagmi";
import { wagmiConfig } from "./lib/wagmi";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App } from "./App";
import { SendPage } from "./pages/SendPage";
import { ClaimPage } from "./pages/ClaimPage";
import { StatusPage } from "./pages/StatusPage";
import { CreateWalletPage } from "./pages/CreateWalletPage";
import "./styles.css";

const queryClient = new QueryClient();

const router = createBrowserRouter([
  { path: "/", element: <App /> },
  { path: "/send", element: <SendPage /> },
  { path: "/claim/:id", element: <ClaimPage /> },
  { path: "/status/:id", element: <StatusPage /> },
  { path: "/create", element: <CreateWalletPage /> },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>
);
