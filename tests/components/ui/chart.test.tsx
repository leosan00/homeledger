/**
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { type ChartConfig, ChartContainer, ChartTooltipContent } from "@/components/ui/chart";

// jsdom has no layout, so the real ResponsiveContainer never renders its children.
jest.mock("recharts", () => ({
  ...jest.requireActual("recharts"),
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => children,
}));

const config = {
  income: { label: "Receitas", color: "green" },
} satisfies ChartConfig;

function renderTooltip(props: Partial<React.ComponentProps<typeof ChartTooltipContent>>) {
  return render(
    <ChartContainer config={config}>
      <ChartTooltipContent
        active
        label="jan"
        payload={[
          {
            name: "income",
            dataKey: "income",
            value: 1234,
            color: "green",
            payload: {},
            graphicalItemId: "income",
          },
        ]}
        {...props}
      />
    </ChartContainer>,
  );
}

describe("ChartTooltipContent", () => {
  it("labels each row from the chart config and formats numeric values", () => {
    renderTooltip({});
    expect(screen.getByText("Receitas")).toBeInTheDocument();
    expect(screen.getByText((1234).toLocaleString())).toBeInTheDocument();
    expect(screen.getByText("jan")).toBeInTheDocument();
  });

  it("hands each row to a custom formatter when one is given", () => {
    renderTooltip({ formatter: (value, name) => <span>{`${name}=${value}`}</span> });
    expect(screen.getByText("income=1234")).toBeInTheDocument();
    expect(screen.queryByText("Receitas")).not.toBeInTheDocument();
  });

  it("renders nothing when inactive", () => {
    const { container } = renderTooltip({ active: false });
    expect(container.querySelector(".shadow-xl")).not.toBeInTheDocument();
  });
});
