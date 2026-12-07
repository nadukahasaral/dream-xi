
import React, { useMemo, useRef, useState, useEffect } from "react";
import {
  Plus, Trash2, Users, Monitor, Minimize2, ImagePlus,
  CircleUserRound, Moon, Sun, ArrowLeft, ArrowRight,
  Check, X, Trophy, ListOrdered
} from "lucide-react";

const COUNTRIES = [
  "Afghanistan", "Australia", "Austria", "Bahrain", "Bangladesh",
  "Belgium", "Bermuda", "Bhutan", "Botswana", "Brazil",
  "Bulgaria", "Cambodia", "Cameroon", "Canada", "Cayman Islands",
  "China", "Cook Islands", "Costa Rica", "Croatia", "Cyprus",
  "Czech Republic", "Denmark", "Estonia", "Eswatini", "Fiji",
  "Finland", "France", "Germany", "Ghana", "Gibraltar",
  "Greece", "Guernsey", "Hong Kong", "Hungary", "India",
  "Indonesia", "Iran", "Ireland", "Isle of Man", "Israel",
  "Italy", "Japan", "Jersey", "Kenya", "Kuwait",
  "Lesotho", "Luxembourg", "Malawi", "Malaysia", "Maldives",
  "Malta", "Mexico", "Mongolia", "Mozambique", "Myanmar",
  "Namibia", "Nepal", "Netherlands", "New Zealand", "Nigeria",
  "Norway", "Oman", "Pakistan", "Panama", "Papua New Guinea",
  "Peru", "Philippines", "Poland", "Portugal", "Qatar",
  "Romania", "Rwanda", "Samoa", "Saudi Arabia", "Scotland",
  "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovenia",
  "South Africa", "South Korea", "Spain", "Sri Lanka",
  "St Helena", "Suriname", "Sweden", "Switzerland", "Tanzania",
  "Thailand", "Turkey", "Uganda", "United Arab Emirates",
  "United Kingdom", "United States", "Vanuatu", "Vietnam",
  "West Indies", "Zambia", "Zimbabwe"
];

const ROLES = ["Batter", "Bowler", "All-rounder", "Wicketkeeper"];
const BATTING_HANDS = ["Right-hand batter", "Left-hand batter"];
const BOWLING_ARMS = ["None", "Right-arm", "Left-arm"];
const BOWLING_STYLES = [
  "None", "Fast", "Fast medium", "Medium",
  "Off spin", "Slow left arm", "Leg spin",
  "Left-arm wrist spin"
];

const FORMATS = ["ODI", "T20I", "Test", "T20", "First Class", "Other"];

const emptyPlayer = {
  name: "",
  team: "Sri Lanka",
  role: "Batter",
  battingHand: "Right-hand batter",
  bowlingArm: "None",
  bowlingStyle: "None",
  photo: ""
};

function PlayerPhoto({ player, large = false }) {
  return (
    <div className={`player-photo ${large ? "large" : ""}`}>
      {player?.photo
        ? <img src={player.photo} alt={player.name} />
        : <CircleUserRound size={large ? 34 : 25} strokeWidth={1.5} />}
    </div>
  );
}

function playerDescription(player) {
  if (!player) return "";
  const details = [player.role, player.battingHand];

  if (player.bowlingArm !== "None" &&
      player.bowlingStyle !== "None") {
    details.push(
      `${player.bowlingArm} ${player.bowlingStyle.toLowerCase()}`
    );
  }

  return details.join(" | ");
}

export default function App() {
  const [players, setPlayers] = useState([]);
  const [form, setForm] = useState(emptyPlayer);
  const [editingId, setEditingId] = useState(null);
  const fileRef = useRef(null);

  // Match information
  const [team1, setTeam1] = useState("Sri Lanka");
  const [team2, setTeam2] = useState("India");
  const [matchNumber, setMatchNumber] = useState("1st");
  const [matchType, setMatchType] = useState("ODI");
  const [matchDate, setMatchDate] = useState("2026-12-10");
  const [startTime, setStartTime] = useState("14:30");
  const [venue, setVenue] = useState("Delhi");

  // Main application view
  const [view, setView] = useState("setup");
  const [darkMode, setDarkMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Normal setup
  const [activeTab, setActiveTab] = useState("squad");
  const [teamFilter, setTeamFilter] = useState("Sri Lanka");

  // XI selection
  const [selectionTeam, setSelectionTeam] = useState("Sri Lanka");
  const [pendingPlayer, setPendingPlayer] = useState(null);
  const [battingPosition, setBattingPosition] = useState("1");

  // Each team's XI is stored separately.
  // Array order is batting position: index 0 = No. 1.
  const [playingXIs, setPlayingXIs] = useState({});

  const matchTeams = [team1, team2];

  const teamPlayers = useMemo(
    () => players.filter(p => p.team === teamFilter),
    [players, teamFilter]
  );

  const selectedXI = playingXIs[selectionTeam] || [];

  const selectedPlayerIds = useMemo(
    () => new Set(
      Object.values(playingXIs)
        .flat()
        .filter(Boolean)
        .map(p => p.id)
    ),
    [playingXIs]
  );

  const currentSquad = useMemo(
    () => players.filter(p => p.team === selectionTeam),
    [players, selectionTeam]
  );

  const completedCount = (team) =>
    (playingXIs[team] || []).filter(Boolean).length;

  function updateForm(key, value) {
    setForm(old => ({ ...old, [key]: value }));
  }

  function changeTeams(first, second) {
    if (first === second) {
      alert("Please select two different teams.");
      return false;
    }
    setTeam1(first);
    setTeam2(second);
    setTeamFilter(first);
    setSelectionTeam(first);
    setPendingPlayer(null);
    return true;
  }

  function handlePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please choose an image file.");
      return;
    }

    updateForm("photo", URL.createObjectURL(file));
  }

  function resetForm() {
    setForm({ ...emptyPlayer, team: teamFilter });
    setEditingId(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function savePlayer(event) {
    event.preventDefault();

    if (!form.name.trim()) {
      alert("Please enter the player's name.");
      return;
    }

    const normalized = {
      ...form,
      name: form.name.trim(),
      bowlingArm:
        form.bowlingArm === "None" || form.bowlingStyle === "None"
          ? "None" : form.bowlingArm,
      bowlingStyle:
        form.bowlingArm === "None" || form.bowlingStyle === "None"
          ? "None" : form.bowlingStyle
    };

    if (editingId) {
      setPlayers(old =>
        old.map(p => p.id === editingId
          ? { ...normalized, id: editingId }
          : p
        )
      );

      // Update player information in existing XIs too.
      setPlayingXIs(old => {
        const updated = { ...old };
        Object.keys(updated).forEach(team => {
          updated[team] = updated[team].map(p =>
            p?.id === editingId
              ? { ...normalized, id: editingId }
              : p
          );
        });
        return updated;
      });
    } else {
      setPlayers(old => [
        ...old,
        { ...normalized, id: crypto.randomUUID() }
      ]);
    }

    resetForm();
  }

  function editPlayer(player) {
    setForm({ ...player });
    setEditingId(player.id);
    setTeamFilter(player.team);
    setActiveTab("squad");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deletePlayer(id) {
    if (!window.confirm("Delete this player from the squad and XI?")) {
      return;
    }

    setPlayers(old => old.filter(p => p.id !== id));

    setPlayingXIs(old => {
      const updated = { ...old };
      Object.keys(updated).forEach(team => {
        updated[team] = updated[team].map(p =>
          p?.id === id ? null : p
        );
      });
      return updated;
    });

    if (pendingPlayer?.id === id) setPendingPlayer(null);
    if (editingId === id) resetForm();
  }

  // Select a player from the squad before assigning a position.
  function choosePlayer(player) {
    const currentXI = playingXIs[selectionTeam] || [];

    if (currentXI.some(p => p?.id === player.id)) {
      alert("This player is already in the Playing XI.");
      return;
    }

    if (currentXI.filter(Boolean).length >= 11) {
      alert("This team's Playing XI already has 11 players.");
      return;
    }

    setPendingPlayer(player);

    const firstEmpty = currentXI.findIndex(p => !p);
    setBattingPosition(String(firstEmpty >= 0 ? firstEmpty + 1 : 1));
  }

  // Add the pending player to the selected batting position.
  function addPlayerToXI() {
    if (!pendingPlayer) {
      alert("First select a player from the squad.");
      return;
    }

    const position = Number(battingPosition) - 1;

    setPlayingXIs(old => {
      const current = [...(old[selectionTeam] || Array(11).fill(null))];

      // Remove this player from another position, if present.
      const existingPosition = current.findIndex(
        p => p?.id === pendingPlayer.id
      );

      if (existingPosition !== -1) {
        current[existingPosition] = null;
      }

      // If position is occupied, move that player back to the squad.
      // The new selection takes the requested position.
      current[position] = pendingPlayer;

      return {
        ...old,
        [selectionTeam]: current
      };
    });

    setPendingPlayer(null);
  }

  function removeFromXI(team, position) {
    setPlayingXIs(old => {
      const current = [...(old[team] || Array(11).fill(null))];
      current[position] = null;
      return { ...old, [team]: current };
    });
  }

  function switchSelectionTeam(team) {
    setSelectionTeam(team);
    setPendingPlayer(null);
    setBattingPosition("1");
  }

  function resetXI(team) {
    if (!window.confirm(`Clear the entire Playing XI for ${team}?`)) {
      return;
    }

    setPlayingXIs(old => ({
      ...old,
      [team]: Array(11).fill(null)
    }));
    setPendingPlayer(null);
  }

  // Fullscreen controls
  async function enterFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      alert("Fullscreen is not supported in this browser.");
    }
    setIsFullscreen(true);
  }

  async function exitFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {}
    setIsFullscreen(false);
  }

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener(
      "fullscreenchange", handleFullscreenChange
    );
  }, []);

  async function showPresentation(nextView) {
    setView(nextView);
    await enterFullscreen();
  }

  async function backToSetup() {
    await exitFullscreen();
    setView("setup");
  }

  const formattedDate = matchDate
    ? new Date(`${matchDate}T00:00:00`).toLocaleDateString("en-GB")
    : "Date not set";

  function MatchLine() {
    return (
      <div className="match-inline">
        <strong>{team1} vs {team2}</strong>
        <span>|</span>
        <span>{matchNumber} {matchType}</span>
        <span>|</span>
        <span>Date: {formattedDate}</span>
        <span>|</span>
        <span>Time: {startTime || "Not set"}</span>
        <span>|</span>
        <span>Venue: {venue || "Not set"}</span>
      </div>
    );
  }

 
function PresentationHeader({ title }) {
  return (
    <>
      <div className="presentation-title">
        <div>
          <h1>{title}</h1>
          <p>Dream XI | Team selection presentation</p>
        </div>

        <button className="button button-dark" onClick={backToSetup}>
          <Minimize2 size={16} />
          Exit Full Screen
        </button>
      </div>

      <div className="match-panel match-presentation">
        <MatchLine />
      </div>
    </>
  );
}


  function SquadPresentation() {
    return (
      <div className="full-presentation">
        <PresentationHeader title="Team Squads" />

        <div className="squad-presentation-grid">
          {matchTeams.map(team => {
            const squad = players.filter(p => p.team === team);

            return (
              <section className="presentation-team-column" key={team}>
                <div className="presentation-team-heading">
                  <h2>{team}</h2>
                  <span>{squad.length} Players</span>
                </div>

                <div className="presentation-squad-grid">
                  {squad.map(player => (
                    <div className="presentation-player-card" key={player.id}>
                      <PlayerPhoto player={player} />
                      <div className="presentation-player-info">
                        <strong>{player.name}</strong>
                        <small>{playerDescription(player)}</small>
                      </div>
                      {selectedPlayerIds.has(player.id) &&
                        <span className="presentation-check">
                          <Check size={16} />
                        </span>}
                    </div>
                  ))}

                  {squad.length === 0 &&
                    <div className="empty-state">No players added yet.</div>}
                </div>
              </section>
            );
          })}
        </div>

        <div className="presentation-bottom">
          <span>Dream XI · Squad presentation</span>
          <button className="button button-primary"
            onClick={() => setView("xi-selection")}>
            Continue to XI selection <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  function XISelectionPresentation() {
    return (
      <div className="full-presentation">
        <PresentationHeader title="Playing XI Selection" />

        <div className="selection-team-switch">
          {matchTeams.map(team => (
            <button
              key={team}
              className={`team-tab ${selectionTeam === team ? "active" : ""}`}
              onClick={() => switchSelectionTeam(team)}
            >
              {team} · {completedCount(team)}/11
            </button>
          ))}
        </div>

        <div className="xi-selection-workspace">
          {/* LEFT SIDE: FULL SQUAD */}
          <section className="xi-squad-column">
            <div className="xi-column-heading">
              <div>
                <span className="eyebrow">AVAILABLE PLAYERS</span>
                <h2>Available Squad</h2>
              </div>
              <span className="count-pill">{currentSquad.length} Players</span>
            </div>

            <div className="xi-squad-list">
              {currentSquad.map(player => {
                const alreadySelected = selectedXI.some(
                  p => p?.id === player.id
                );
                const isPending = pendingPlayer?.id === player.id;

                return (
                  <button
                    key={player.id}
                    className={`xi-squad-player
                      ${alreadySelected ? "already-selected" : ""}
                      ${isPending ? "pending-player" : ""}`}
                    onClick={() => choosePlayer(player)}
                    disabled={alreadySelected}
                  >
                    <PlayerPhoto player={player} />
                    <div className="presentation-player-info">
                      <strong>{player.name}</strong>
                      <small>{playerDescription(player)}</small>
                    </div>
                    {alreadySelected
                      ? <span className="presentation-check"><Check size={16} /></span>
                      : isPending
                        ? <span className="pending-label">Selected</span>
                        : <span className="presentation-add">+</span>}
                  </button>
                );
              })}

              {currentSquad.length === 0 &&
                <div className="empty-state">
                  No players in this squad. Add players in normal setup.
                </div>}
            </div>

            <div className="xi-add-controls">
              <div className="selected-player-summary">
                {pendingPlayer ? (
                  <>
                    <PlayerPhoto player={pendingPlayer} />
                    <div>
                      <strong>{pendingPlayer.name}</strong>
                      <small>Ready to assign a batting position</small>
                    </div>
                  </>
                ) : (
                  <span>Select a player from the squad first.</span>
                )}
              </div>

              <div className="position-controls">
                <label className="field">
                  <span>Batting position</span>
                  <select
                    value={battingPosition}
                    onChange={e => setBattingPosition(e.target.value)}
                    disabled={!pendingPlayer}
                  >
                    {Array.from({ length: 11 }, (_, i) => (
                      <option value={String(i + 1)} key={i}>
                        No. {i + 1}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  className="button button-primary add-xi-button"
                  onClick={addPlayerToXI}
                  disabled={!pendingPlayer}
                >
                  <Plus size={16} /> Add to XI
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT SIDE: ONE-COLUMN PLAYING XI */}
          <section className="xi-right-column">
            <div className="xi-column-heading">
              <div>
                <span className="eyebrow">BATTING ORDER</span>
                <h2>{selectionTeam} Playing XI</h2>
              </div>
              <span className="count-pill">
                {completedCount(selectionTeam)} / 11
              </span>
            </div>

            <div className="xi-one-column-list">
              {Array.from({ length: 11 }, (_, index) => {
                const player = selectedXI[index];

                return (
                  <div
                    className={`xi-order-card ${player ? "xi-filled" : "xi-vacant"}`}
                    key={index}
                  >
                    <span className="xi-order-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    {player ? (
                      <>
                        <PlayerPhoto player={player} />
                        <div className="xi-player-details">
                          <strong>{player.name}</strong>
                          <span>{playerDescription(player)}</span>
                        </div>
                        <button
                          className="remove-xi-button"
                          title="Remove from XI"
                          onClick={() => removeFromXI(selectionTeam, index)}
                        >
                          <X size={16} />
                        </button>
                      </>
                    ) : (
                      <span className="vacant-label">Batting position {index + 1}</span>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              className="button button-outline reset-xi-button"
              onClick={() => resetXI(selectionTeam)}
            >
              <Trash2 size={14} /> Clear {selectionTeam} XI
            </button>
          </section>
        </div>

        <div className="presentation-bottom">
          <span>
            Select a player → Choose batting position → Add to XI
          </span>
          <div className="launch-buttons">
            <button
              className="button button-outline"
              onClick={() => switchSelectionTeam(
                selectionTeam === team1 ? team2 : team1
              )}
            >
              Switch team <ArrowRight size={15} />
            </button>
            <button
              className="button button-primary"
              onClick={() => setView("both-xi")}
            >
              Show both Playing XIs <Trophy size={15} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  function BothXIPresentation() {
    return (
      <div className="full-presentation">
        <PresentationHeader title="Dream XI – Selected Playing XIs" />

        <div className="both-xi-grid">
          {matchTeams.map(team => {
            const xi = playingXIs[team] || [];

            return (
              <section className="both-xi-team" key={team}>
                <div className="presentation-team-heading">
                  <h2>{team}</h2>
                  <span>{completedCount(team)} / 11 Players</span>
                </div>

                <div className="both-xi-list">
                  {Array.from({ length: 11 }, (_, index) => {
                    const player = xi[index];

                    return (
                      <div
                        className={`both-xi-player ${player ? "" : "xi-vacant"}`}
                        key={index}
                      >
                        <span className="xi-order-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {player ? (
                          <>
                            <PlayerPhoto player={player} />
                            <div className="xi-player-details">
                              <strong>{player.name}</strong>
                              <span>{playerDescription(player)}</span>
                            </div>
                          </>
                        ) : (
                          <span className="vacant-label">Not selected</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <div className="presentation-bottom">
          <span>Dream XI · Official Playing XI</span>
          <button
            className="button button-primary"
            onClick={() => setView("xi-selection")}
          >
            <ArrowLeft size={15} /> Back to XI selection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`app ${darkMode ? "dark-mode" : ""} ${isFullscreen ? "presentation-mode" : ""}`}>
      {view === "setup" && <header className="topbar">
        <div className="brand">
          <div className="brand-mark">D</div>
          <div>
            <strong>Dream XI</strong>
            <span>PLAYING XI SELECTOR</span>
          </div>
        </div>

        <div className="top-actions">
          <button
            className="button button-theme"
            onClick={() => setDarkMode(v => !v)}
            title="Switch theme"
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            {darkMode ? "Light" : "Dark"}
          </button>

          {view === "setup" ? (
            <button className="button button-dark" onClick={() => showPresentation("squad")}>
              <Monitor size={17} /> Present squad
            </button>
          ) : (
            <button className="button button-dark" onClick={backToSetup}>
              <Minimize2 size={17} /> Exit presentation
            </button>
          )}
        </div>
      </header>}

      {view === "squad" && <main className="page"><SquadPresentation /></main>}
      {view === "xi-selection" && <main className="page"><XISelectionPresentation /></main>}
      {view === "both-xi" && <main className="page"><BothXIPresentation /></main>}

      {view === "setup" && (
        <main className="page">
          <section className="intro">
            <div>
              <p className="eyebrow">TEAM MANAGEMENT</p>
              <h1>Build your Playing XI</h1>
              <p className="subtext">
                Manage two squads, select players and prepare your match presentation.
              </p>
            </div>
            <div className="intro-icon"><Users size={27} /></div>
          </section>

          {/* MATCH DETAILS */}
          <section className="match-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">MATCH INFORMATION</span>
                <h2>Match details</h2>
              </div>
            </div>

            <div className="match-fields">
              <label className="field">
                <span>Team 1</span>
                <select
                  value={team1}
                  onChange={e => changeTeams(e.target.value, team2)}
                >
                  {COUNTRIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </label>

              <label className="field">
                <span>Team 2</span>
                <select
                  value={team2}
                  onChange={e => changeTeams(team1, e.target.value)}
                >
                  {COUNTRIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </label>

              <label className="field">
                <span>Match number</span>
                <input value={matchNumber}
                  onChange={e => setMatchNumber(e.target.value)}
                  placeholder="1st" />
              </label>

              <label className="field">
                <span>Match type</span>
                <select value={matchType} onChange={e => setMatchType(e.target.value)}>
                  {FORMATS.map(f => <option key={f}>{f}</option>)}
                </select>
              </label>

              <label className="field">
                <span>Date</span>
                <input type="date" value={matchDate}
                  onChange={e => setMatchDate(e.target.value)} />
              </label>

              <label className="field">
                <span>Starting time</span>
                <input type="time" value={startTime}
                  onChange={e => setStartTime(e.target.value)} />
              </label>

              <label className="field">
                <span>Venue</span>
                <input value={venue}
                  onChange={e => setVenue(e.target.value)}
                  placeholder="Stadium / city" />
              </label>
            </div>
          </section>

          {/* PRESENTATION SHORTCUTS */}
          <section className="presentation-launch">
            <div>
              <span className="eyebrow">PRESENTATION MODES</span>
              <h2>Choose your presentation</h2>
              <p>Open each screen separately while recording.</p>
            </div>

            <div className="launch-buttons">
              <button className="button button-outline"
                onClick={() => showPresentation("squad")}>
                <Users size={16} /> Show squads
              </button>
              <button className="button button-outline"
                onClick={() => showPresentation("xi-selection")}>
                <ListOrdered size={16} /> Select XI
              </button>
              <button className="button button-primary"
                onClick={() => showPresentation("both-xi")}>
                <Trophy size={16} /> Show both XIs
              </button>
            </div>
          </section>

          {/* NORMAL PLAYER MANAGEMENT */}
          <div className="workspace">
            <section className="builder-panel">
              <div className="tabs">
                <button
                  className={`tab ${activeTab === "squad" ? "active" : ""}`}
                  onClick={() => setActiveTab("squad")}
                >
                  Add / Edit Squad
                </button>
                <button
                  className={`tab ${activeTab === "players" ? "active" : ""}`}
                  onClick={() => setActiveTab("players")}
                >
                  Squad Players
                </button>
              </div>

              {activeTab === "squad" ? (
                <form className="player-form" onSubmit={savePlayer}>
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">SQUAD SETUP</span>
                      <h2>{editingId ? "Edit player" : "Add a player"}</h2>
                    </div>
                  </div>

                  <div className="form-grid">
                    <label className="field full">
                      <span>Player name</span>
                      <input value={form.name}
                        onChange={e => updateForm("name", e.target.value)}
                        placeholder="Enter player name" />
                    </label>

                    <label className="field">
                      <span>Team</span>
                      <select value={form.team}
                        onChange={e => updateForm("team", e.target.value)}>
                        {matchTeams.map(t => <option key={t}>{t}</option>)}
                      </select>
                    </label>

                    <label className="field">
                      <span>Player type</span>
                      <select value={form.role}
                        onChange={e => updateForm("role", e.target.value)}>
                        {ROLES.map(r => <option key={r}>{r}</option>)}
                      </select>
                    </label>

                    <label className="field">
                      <span>Batting style</span>
                      <select value={form.battingHand}
                        onChange={e => updateForm("battingHand", e.target.value)}>
                        {BATTING_HANDS.map(v => <option key={v}>{v}</option>)}
                      </select>
                    </label>

                    <label className="field">
                      <span>Bowling arm</span>
                      <select value={form.bowlingArm}
                        onChange={e => updateForm("bowlingArm", e.target.value)}>
                        {BOWLING_ARMS.map(v => <option key={v}>{v}</option>)}
                      </select>
                    </label>

                    <label className="field full">
                      <span>Bowling style</span>
                      <select value={form.bowlingStyle}
                        onChange={e => updateForm("bowlingStyle", e.target.value)}>
                        {BOWLING_STYLES.map(v => <option key={v}>{v}</option>)}
                      </select>
                    </label>
                  </div>

                  <div className="photo-row">
                    <div className="photo-preview">
                      {form.photo
                        ? <img src={form.photo} alt="Preview" />
                        : <ImagePlus size={25} />}
                    </div>
                    <div className="photo-copy">
                      <strong>Player photograph</strong>
                      <span>JPG, PNG or WebP</span>
                    </div>
                    <input ref={fileRef} className="hidden-input"
                      type="file" accept="image/*" onChange={handlePhoto} />
                    <button type="button" className="button button-outline"
                      onClick={() => fileRef.current?.click()}>
                      Choose image
                    </button>
                  </div>

                  <div className="form-actions">
                    {editingId && (
                      <button type="button" className="button button-outline"
                        onClick={resetForm}>Cancel</button>
                    )}
                    <button className="button button-primary" type="submit">
                      <Plus size={16} />
                      {editingId ? "Update player" : "Add to squad"}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <label className="field">
                    <span>Choose team</span>
                    <select value={teamFilter}
                      onChange={e => setTeamFilter(e.target.value)}>
                      {matchTeams.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </label>

                  <div className="squad-list normal-player-list">
                    {teamPlayers.map(player => (
                      <div className="squad-player" key={player.id}>
                        <PlayerPhoto player={player} />
                        <div className="player-info">
                          <strong>{player.name}</strong>
                          <span>{playerDescription(player)}</span>
                          {selectedXI.some(p => p?.id === player.id) &&
                            <small>Selected in Playing XI</small>}
                        </div>
                        <div className="player-actions">
                          <button onClick={() => editPlayer(player)}>Edit</button>
                          <button onClick={() => deletePlayer(player.id)}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                    {teamPlayers.length === 0 &&
                      <div className="empty-state">No players added yet.</div>}
                  </div>
                </>
              )}
            </section>

            <section className="squad-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">PLAYER DATABASE</span>
                  <h2>Squad overview</h2>
                </div>
              </div>

              <div className="team-tabs">
                {matchTeams.map(team => (
                  <button key={team}
                    className={`team-tab ${teamFilter === team ? "active" : ""}`}
                    onClick={() => setTeamFilter(team)}>
                    {team}
                  </button>
                ))}
              </div>

              <div className="squad-list">
                {teamPlayers.map(player => (
                  <div className="squad-player" key={player.id}>
                    <PlayerPhoto player={player} />
                    <div className="player-info">
                      <strong>{player.name}</strong>
                      <span>{playerDescription(player)}</span>
                    </div>
                    <div className="player-actions">
                      <button onClick={() => editPlayer(player)}>Edit</button>
                      <button onClick={() => deletePlayer(player.id)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
                {teamPlayers.length === 0 &&
                  <div className="empty-state">
                    Add players using the squad form.
                  </div>}
              </div>
            </section>
          </div>

          <footer>
            <strong>Dream XI</strong>
            <span>Team selection made simple.</span>
          </footer>
        </main>
      )}
    </div>
  );
}
