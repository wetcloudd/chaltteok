"use client";

import { Tab, TabList, TabListItem, TabPanel } from "@montage-ui/core";
import type { ReactNode } from "react";

/** 원티드 몽타주 탭 */
function Tabs({ value, onValueChange, children }: { value: string; onValueChange?: (v: string) => void; children?: ReactNode }) {
  return (
    <Tab value={value} onValueChange={onValueChange} disableScrollMoveOnChange>
      {children}
    </Tab>
  );
}

/** className은 감싸는 상자에 준다 (예: 화면 위에 붙는 sticky) */
function TabsList({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={className}>
      <TabList resize="fill" horizontalPadding={false}>
        {children}
      </TabList>
    </div>
  );
}

function TabsTrigger({ value, children }: { value: string; children?: ReactNode }) {
  return <TabListItem value={value}>{children}</TabListItem>;
}

function TabsContent({ value, children }: { value: string; children?: ReactNode }) {
  return <TabPanel value={value}>{children}</TabPanel>;
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
