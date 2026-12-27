"use client";

import * as React from "react";
import { Suspense } from "react";
import "react-toastify/dist/ReactToastify.css";
import SizeContext from "../lib/context/sizeContext";
import NavigationBar from "../components/navigationBar";
import { ThemeProvider } from "./ThemeProvider";
import * as toast from "react-toastify";
import SettingsComponent from "../components/settingsContainer";
import { useAppSelector } from "../lib/hooks/redux";
import { cn } from "../lib/utils";
import useMessage from "../lib/hooks/useMessage";
import { usePathname } from "next/navigation";
import { deepSiamLocaleOf } from "@/lib/deepsiamLocale";

interface ContentProviderProps {
  children: React.ReactNode;
}

const ContentProvider: React.FC<ContentProviderProps> = ({ children }) => {
  const { user } = useAppSelector(state => state.auth);
  const { getMessagesData } = useMessage();
  const pathname = usePathname();
  const hideStaffNav = deepSiamLocaleOf(pathname) === "en" || deepSiamLocaleOf(pathname) === "ru";
  const sizeContent = React.useContext(SizeContext);
  const bottomBarRef = React.useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = React.useState<number>(
    sizeContent.height,
  );
  ("use client");

  const fetchData = async () => {
    try {
      await getMessagesData();
    } catch (error: any) {
      console.error(error);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, []);

  React.useEffect(() => {
    // The phone navigation is now a vertical bar on the right, so content uses the full height.
    setContentHeight(sizeContent.height);
  }, [sizeContent.height, bottomBarRef, bottomBarRef.current]);

  return (
    <div className="w-screen h-screen md:h-[100vh] flex flex-col relative">
      <div
        className={cn(
          "app-shell w-full lg:max-w-[90rem] 4k:max-w-[160rem] mx-auto lg:flex p-4 relative md:!h-screen md:!max-h-screen",
          hideStaffNav ? "max-lg:!pr-4 max-md:!pb-4" : "max-lg:pr-[calc(5.5rem+0.75rem)]",
          // Phones: the right rail is replaced by a bottom footer, so drop the rail gutter and clear the footer.
          !hideStaffNav && "max-md:!pr-4 max-md:!pb-[calc(3.5rem+env(safe-area-inset-bottom))]",
          {
            "pb-[calc(max(env(safe-area-inset-bottom), 16px) - 16px)]": user,
          },
        )}
        style={{
          height: contentHeight,
          maxHeight: contentHeight,
        }}
      >
        {!hideStaffNav && <Suspense fallback={null}><NavigationBar ref={bottomBarRef} /></Suspense>}

        <ThemeProvider>
          <div className="relative z-[51]">
            <toast.ToastContainer
              stacked
              newestOnTop
              theme="light"
              autoClose={2500}
              draggablePercent={60}
              className="!mb-2 z-[51] max-md:!mb-[calc(3.5rem+env(safe-area-inset-bottom))]"
              transition={toast.Flip}
              position="bottom-center"
              pauseOnHover={false}
            />
          </div>
          <div className="w-full h-full flex flex-col relative z-10 scrollbar-hide md:scrollbar-visible md:px-4 overflow-auto overflow-x-clip">
            {user && !hideStaffNav && <SettingsComponent />}
            {children}
          </div>
        </ThemeProvider>
      </div>
    </div>
  );
};

export default ContentProvider;
