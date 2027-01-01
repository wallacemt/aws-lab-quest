import { useId } from "react";
import {
  layoutLabDiagram,
  type LabDiagram as LabDiagramData,
  type LabDiagramLayout,
} from "../lib/lab-diagram";
import "../labs.css";

/** Larguras em que a versão deitada aparece. As mesmas estão em `labs.css`. */
const WIDE_FROM = [420, 560, 700, 840, 980];

/** O desenho é só visual: a lista numerada abaixo dele conta o mesmo caminho em texto. */
export function LabDiagram({ diagram }: { diagram: LabDiagramData }) {
  const wide = layoutLabDiagram(diagram);
  // Abaixo de 85% do tamanho, a letra fica pequena demais.
  const wideFrom = WIDE_FROM.find((width) => width >= wide.width * 0.85);
  return (
    <figure className="lab-diagram" data-wide-from={wideFrom}>
      <DiagramSvg layout={wide} className="lab-diagram-wide" />
      <DiagramSvg layout={layoutLabDiagram(diagram, true)} className="lab-diagram-tall" />
      <figcaption>
        <ol className="lab-flow-list" aria-label="Caminho dos dados">
          {diagram.edges.map((edge) => (
            <li key={`${edge.from}-${edge.to}`}>{edge.label}</li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}

function DiagramSvg({ layout, className }: { layout: LabDiagramLayout; className: string }) {
  const arrow = useId();
  const { width, height, icon } = layout.node;
  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      style={{ maxWidth: layout.width * 1.15 }}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <marker
          id={arrow}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path className="lab-diagram-arrow" d="M1 1 9 5 1 9" />
        </marker>
      </defs>
      {layout.groups.map((group) => (
        <rect
          key={group.id}
          className="lab-diagram-group"
          data-kind={group.kind}
          x={group.x}
          y={group.y}
          width={group.width}
          height={group.height}
        />
      ))}
      {layout.edges.map((edge) => (
        <polyline
          key={edge.number}
          className="lab-diagram-edge"
          points={edge.points.map((point) => `${point.x},${point.y}`).join(" ")}
          markerEnd={`url(#${arrow})`}
        />
      ))}
      {layout.groups.map((group) => (
        <g key={group.id}>
          {group.kind !== "generic" && (
            <image
              href={`/aws/group-${group.kind}.svg`}
              x={group.x}
              y={group.y}
              width="26"
              height="26"
            />
          )}
          <text
            className="lab-diagram-group-label"
            x={group.x + (group.kind === "generic" ? 10 : 34)}
            y={group.y + 18}
          >
            {group.label}
          </text>
        </g>
      ))}
      {layout.nodes.map((node) => {
        const center = node.x + width / 2;
        return (
          <g key={node.id}>
            {/* Alguns ícones têm fundo transparente e sumiriam no tema escuro. */}
            <rect x={center - icon / 2} y={node.y} width={icon} height={icon} rx="4" fill="#fff" />
            <image
              href={`/aws/${node.icon}.svg`}
              x={center - icon / 2}
              y={node.y}
              width={icon}
              height={icon}
            />
            <text x={center} y={node.y + icon + 18}>
              {node.label}
            </text>
            <text className="lab-diagram-service" x={center} y={node.y + height - 6}>
              {node.service}
            </text>
          </g>
        );
      })}
      {layout.edges.map((edge) => (
        <g key={edge.number} className="lab-diagram-badge">
          <rect x={edge.badge.x - 11} y={edge.badge.y - 11} width="22" height="22" rx="4" />
          <text x={edge.badge.x} y={edge.badge.y + 4.5}>
            {edge.number}
          </text>
        </g>
      ))}
    </svg>
  );
}
