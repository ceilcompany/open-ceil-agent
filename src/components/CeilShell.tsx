import type { CSSProperties, ReactNode } from "react";
import {
  Brain,
  FileText,
  Folder,
  Globe2,
  Layers3,
  Network,
  Plus,
  Settings2,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/cn";

type ShellProps = {
  projectRail: ReactNode;
  agentPanel?: ReactNode;
  workspace: ReactNode;
  preview: ReactNode;
  focusMode?: boolean;
};

export function CeilShell({
  projectRail,
  agentPanel,
  workspace,
  preview,
  focusMode = false,
}: ShellProps) {
  return (
    <div
      data-ceil-shell="true"
      className={cn("ceil-shell min-h-0 flex-1", focusMode && "ceil-shell--focus")}
    >
      {!focusMode && (
        <nav
          data-ceil-region="projects"
          aria-label="Projects"
          className="ceil-shell__surface ceil-shell__projects"
        >
          {projectRail}
        </nav>
      )}
      {!focusMode && (
        <section
          data-ceil-region="agents"
          aria-label="Agents"
          className="ceil-shell__surface ceil-shell__agents"
        >
          {agentPanel}
        </section>
      )}
      <section
        data-ceil-region="chat"
        aria-label={focusMode ? "Workspace" : "Project chat"}
        className="ceil-shell__surface ceil-shell__chat"
      >
        {workspace}
      </section>
      {!focusMode && (
        <aside
          data-ceil-region="preview"
          aria-label="Project preview"
          className="ceil-shell__surface ceil-shell__preview"
        >
          {preview}
        </aside>
      )}
    </div>
  );
}

type ProjectRailProps = {
  onOpenTeam: () => void;
  onOpenSettings: () => void;
};

const projectMarks = [
  { className: "ceil-project-mark--violet", label: "Current project" },
  { className: "ceil-project-mark--orange", label: "Creative project" },
  { className: "ceil-project-mark--green", label: "Research project" },
  { className: "ceil-project-mark--blue", label: "Operations project" },
];

export function CeilProjectRail({ onOpenTeam, onOpenSettings }: ProjectRailProps) {
  return (
    <div className="flex h-full flex-col items-center px-2 py-2.5">
      <div className="flex flex-col items-center gap-2" aria-label="Project spaces">
        {projectMarks.map((project, index) => (
          <div
            key={project.label}
            aria-label={project.label}
            aria-current={index === 0 ? "page" : undefined}
            className={cn("ceil-project-mark", project.className, index === 0 && "is-current")}
          >
            {index === 0 ? <span aria-hidden>◇</span> : <Layers3 aria-hidden size={17} />}
          </div>
        ))}
        <div className="ceil-project-mark ceil-project-mark--add" aria-label="Add project">
          <Plus aria-hidden size={17} />
        </div>
      </div>

      <div className="mt-auto flex flex-col items-center gap-1.5">
        <button type="button" onClick={onOpenTeam} className="ceil-rail-button" aria-label="Open team map">
          <Network aria-hidden size={17} />
        </button>
        <button type="button" onClick={onOpenSettings} className="ceil-rail-button" aria-label="Open settings">
          <Settings2 aria-hidden size={18} />
        </button>
      </div>
    </div>
  );
}

type PreviewAgent = { id: string; name: string };

export function CeilPreviewPanel({ agents }: { agents: PreviewAgent[] }) {
  const visibleAgents = agents.slice(0, 6);
  const previewTools = [
    { label: "Browser", description: "Project pages and live research", icon: Globe2 },
    { label: "Terminal", description: "Build and runtime output", icon: Terminal },
    { label: "Files", description: "Project files and folders", icon: Folder },
    { label: "Content", description: "Images, video, and drafts", icon: FileText },
    { label: "Brain", description: "Project memory and knowledge", icon: Brain },
  ];

  return (
    <div className="ceil-preview-home">
      <header>
        <p className="ceil-eyebrow">ceil preview panel</p>
        <h2>One calm window into this project.</h2>
        <p>See what your agents are making, inspect files, and keep the current task in view.</p>
      </header>

      <section aria-labelledby="ceil-preview-agents">
        <h3 id="ceil-preview-agents" className="ceil-eyebrow">Agents</h3>
        <div className="ceil-preview-agents">
          {visibleAgents.length > 0 ? visibleAgents.map((agent, index) => (
            <div
              key={agent.id}
              className="ceil-preview-agent"
              title={agent.name}
              aria-label={agent.name}
              style={{ "--ceil-agent-index": index } as CSSProperties}
            >
              {agent.name.trim().slice(0, 1).toUpperCase() || "•"}
            </div>
          )) : (
            <p className="ceil-preview-empty">Agents appear here when the project connects.</p>
          )}
        </div>
      </section>

      <div className="ceil-preview-divider" />
      <div className="ceil-preview-tools" aria-label="Preview destinations">
        {previewTools.map(({ label, description, icon: Icon }) => (
          <div key={label} className="ceil-preview-tool">
            <span className="ceil-preview-tool__icon"><Icon aria-hidden size={16} /></span>
            <span className="min-w-0">
              <strong>{label}</strong>
              <small>{description}</small>
            </span>
            <span aria-hidden className="ceil-preview-tool__chevron">›</span>
          </div>
        ))}
      </div>
    </div>
  );
}
