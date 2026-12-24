"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { X } from "lucide-react";

const clothing = {
  head: ["Size", "UK", "Bust / Chest (in)", "Waist (in)", "Hip (in)"],
  rows: [
    ["S", "8", "32–34", "26–28", "35–37"],
    ["M", "10–12", "35–37", "29–31", "38–40"],
    ["L", "14", "38–40", "32–34", "41–43"],
    ["XL", "16", "41–43", "35–37", "44–46"],
    ["XXL", "18", "44–46", "38–40", "47–49"],
  ],
};
const waist = {
  head: ["Size", "Waist (in)", "Hip (in)", "UK"],
  rows: [
    ["26", "26", "36", "8"],
    ["28", "28", "38", "10"],
    ["30", "30", "40", "12"],
    ["32", "32", "42", "14"],
    ["34", "34", "44", "16"],
    ["36", "36", "46", "18"],
  ],
};
const shoes = {
  head: ["EU", "UK", "US (W)", "US (M)", "Foot length (cm)"],
  rows: [
    ["38", "5", "7.5", "6", "24.0"],
    ["39", "6", "8.5", "7", "24.7"],
    ["40", "6.5", "9", "7.5", "25.3"],
    ["41", "7.5", "10", "8.5", "26.0"],
    ["42", "8", "10.5", "9", "26.7"],
    ["43", "9", "11.5", "10", "27.3"],
    ["44", "9.5", "12", "10.5", "28.0"],
    ["45", "10.5", "13", "11.5", "28.7"],
  ],
};
const rings = {
  head: ["US size", "Inner diameter (mm)", "Inner circumference (mm)"],
  rows: [
    ["6", "16.5", "51.9"],
    ["7", "17.3", "54.4"],
    ["8", "18.1", "57.0"],
    ["9", "18.9", "59.5"],
  ],
};

function tableFor(category: string) {
  if (category === "footwear") return { title: "Shoe sizes", ...shoes };
  if (category === "jewellery") return { title: "Ring sizes", ...rings };
  if (category === "jeans-trousers")
    return { title: "Jeans & trousers", ...waist };
  return { title: "Clothing", ...clothing };
}

export function SizeGuideButton({ category }: { category: string }) {
  const [open, setOpen] = useState(false);
  const t = tableFor(category);
  const data = t.rows.map(
    (r) =>
      Object.fromEntries(r.map((c, i) => [String(i), c])) as Record<
        string,
        string
      >,
  );
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        label="Size guide"
        onClick={() => setOpen(true)}
      />
      {open && (
        <Dialog isOpen onOpenChange={setOpen} width={640}>
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="center">
              <Heading level={2}>Size guide: {t.title}</Heading>
              <IconButton
                variant="ghost"
                label="Close"
                icon={<Icon icon={X} />}
                onClick={() => setOpen(false)}
              />
            </HStack>
            <Table
              data={data}
              idKey="0"
              isStriped
              density="compact"
              columns={t.head.map((h, i) => ({ key: String(i), header: h }))}
            />
            <Text type="supporting" color="secondary">
              Between sizes? Size up for a relaxed fit. Message us on WhatsApp
              with your measurements and we&apos;ll recommend the best fit.
            </Text>
          </VStack>
        </Dialog>
      )}
    </>
  );
}
