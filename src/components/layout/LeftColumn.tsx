// Navigation column, styled after Helm's LeftColumn: views on top, Scopes and
// Tags sections that filter Knowledge, Settings in the footer. When the panel
// is closed it collapses to an icon rail.
import { Icon } from "@iconify/react";
import {
  IconButton,
  Nav,
  IconRail as Rail,
  SettingsButton as SharedSettingsButton,
} from "@jordanpapaleo/voltron-ui";
import { repoName } from "../../lib/format";
import { facets } from "../../lib/knowledge";
import { useItems, useOverview } from "../../lib/queries";
import { type Section, useUIStore } from "../../store/ui";

const VIEWS: { id: Section; label: string; icon: string }[] = [
  { id: "learnings", label: "Learnings", icon: "uil:lightbulb-alt" },
  { id: "knowledge", label: "Knowledge", icon: "uil:book-open" },
];

function useSection(): Section | null {
  const screen = useUIStore((s) => s.screen);
  if (screen.name === "help") return null;
  return screen.name === "learnings" ? "learnings" : "knowledge";
}

function useCounts(): Record<Section, number | undefined> {
  const overview = useOverview();
  return { learnings: overview.data?.pending, knowledge: overview.data?.index.total };
}

/** Help (the setup guide) is a destination: a row in the nav, an icon on the rail. */
function useHelp() {
  const { screen, navigate } = useUIStore();
  return { active: screen.name === "help", open: () => navigate({ name: "help" }) };
}

function HelpRow() {
  const help = useHelp();
  return (
    <Nav.Row
      current={help.active}
      onClick={help.open}
      title="Setup guide"
      icon={<Icon icon="uil:question-circle" className="h-4 w-4 shrink-0" aria-hidden="true" />}
    >
      Help
    </Nav.Row>
  );
}

function HelpRailButton() {
  const help = useHelp();
  return (
    <IconButton
      label="Help"
      title="Setup guide"
      aria-current={help.active ? "page" : undefined}
      onClick={help.open}
      className={help.active ? "text-primary" : ""}
    >
      <Icon icon="uil:question-circle" className="h-5 w-5" aria-hidden="true" />
    </IconButton>
  );
}

function SettingsButton() {
  const openSettings = useUIStore((s) => s.openSettings);
  return <SharedSettingsButton onClick={() => openSettings()} />;
}

const count = (n: number, highlight = false) => (
  <span className={`text-xs ${highlight ? "text-primary" : "opacity-40"}`}>{n}</span>
);

export function LeftColumn() {
  const section = useSection();
  const counts = useCounts();
  const { navigate, filter, setFilter } = useUIStore();
  const items = useItems().data ?? [];
  const { tags, repos } = facets(items);
  const tagCount = (tag: string) => items.filter((i) => i.tags.includes(tag)).length;
  const repoCount = (repo: string) => items.filter((i) => i.repo_root === repo).length;
  const showKnowledge = (patch: Parameters<typeof setFilter>[0]) => {
    setFilter(patch);
    navigate({ name: "knowledge" });
  };
  const inKnowledge = section === "knowledge";

  return (
    <Nav label="Navigation" className="min-w-0 overflow-hidden">
      <Nav.Header>
        <Nav.Title
          icon={
            <Icon icon="uil:balance-scale" className="h-5 w-5 text-primary" aria-hidden="true" />
          }
        >
          Judgement
        </Nav.Title>
        {VIEWS.map((v) => (
          <Nav.Row
            key={v.id}
            current={section === v.id}
            onClick={() => navigate({ name: v.id })}
            icon={<Icon icon={v.icon} className="h-4 w-4 shrink-0" aria-hidden="true" />}
            trailing={
              counts[v.id] !== undefined &&
              count(counts[v.id] ?? 0, v.id === "learnings" && !!counts.learnings)
            }
          >
            {v.label}
          </Nav.Row>
        ))}
        <HelpRow />
      </Nav.Header>
      <Nav.Body className="overflow-x-hidden">
        <Nav.Section title="Scopes">
          <Nav.Row
            current={inKnowledge && filter.scope === "all"}
            onClick={() => showKnowledge({ scope: "all" })}
            trailing={count(items.length)}
          >
            All Items
          </Nav.Row>
          <Nav.Row
            current={inKnowledge && filter.scope === "personal"}
            onClick={() => showKnowledge({ scope: "personal" })}
            icon={
              <Icon
                icon="uil:user"
                className="h-3.5 w-3.5 shrink-0 opacity-60"
                aria-hidden="true"
              />
            }
            trailing={count(items.filter((i) => !i.repo_root).length)}
          >
            Personal
          </Nav.Row>
          {repos.map((repo) => (
            <Nav.Row
              key={repo}
              title={repo}
              current={inKnowledge && filter.scope === repo}
              onClick={() => showKnowledge({ scope: repo })}
              icon={
                <Icon
                  icon="uil:folder"
                  className="h-3.5 w-3.5 shrink-0 opacity-60"
                  aria-hidden="true"
                />
              }
              trailing={count(repoCount(repo))}
            >
              {repoName(repo)}
            </Nav.Row>
          ))}
        </Nav.Section>
        {tags.length > 0 && (
          <Nav.Section title="Tags">
            {tags.map((tag) => {
              const active = inKnowledge && filter.tag === tag;
              return (
                <Nav.Row
                  key={tag}
                  current={active}
                  onClick={() => showKnowledge({ tag: active ? "all" : tag })}
                  icon={<span className="text-base-content/40">#</span>}
                  trailing={count(tagCount(tag))}
                >
                  {tag}
                </Nav.Row>
              );
            })}
          </Nav.Section>
        )}
      </Nav.Body>
      <Nav.Footer>
        <SettingsButton />
      </Nav.Footer>
    </Nav>
  );
}

/** The closed state: one icon per view, Settings at the bottom. */
export function IconRail() {
  const section = useSection();
  const counts = useCounts();
  const navigate = useUIStore((s) => s.navigate);
  return (
    <Rail label="Navigation">
      {VIEWS.map((v) => (
        <IconButton
          key={v.id}
          label={v.label}
          title={counts[v.id] !== undefined ? `${v.label} (${counts[v.id]})` : v.label}
          aria-current={section === v.id ? "page" : undefined}
          onClick={() => navigate({ name: v.id })}
          className={`relative ${section === v.id ? "text-primary" : ""}`}
        >
          <Icon icon={v.icon} className="h-5 w-5" aria-hidden="true" />
          {v.id === "learnings" && !!counts.learnings && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary"
            />
          )}
        </IconButton>
      ))}
      <HelpRailButton />
      <Rail.Spacer />
      <SettingsButton />
    </Rail>
  );
}
