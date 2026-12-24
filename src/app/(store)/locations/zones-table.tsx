"use client";

import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export type ZoneRow = { id: string; zone: string; states: string; fee: string; eta: string };

export function ZonesTable({ rows }: { rows: ZoneRow[] }) {
  return (
    <Table
      data={rows}
      idKey="id"
      columns={[
        {
          key: "zone",
          header: "Zone",
          renderCell: (r) => (
            <VStack gap={0.5}>
              <Text>{r.zone}</Text>
              <Text type="supporting" color="secondary">{r.states}</Text>
            </VStack>
          ),
        },
        { key: "fee", header: "Fee" },
        { key: "eta", header: "Time" },
      ]}
    />
  );
}
