import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { GithubSpaceScene } from '../features/explorer/components/scene/GithubSpaceScene'
import { useGithubData } from '../features/explorer/hooks/useGithubData'
import { RepoExplorerOverlay } from '../features/explorer/components/hud/RepoExplorerOverlay'
import { PlanetCard } from '../features/explorer/components/hud/PlanetCard'
import { ScannerTooltip } from '../features/explorer/components/hud/ScannerTooltip'
import { TopHUD } from '../features/explorer/components/hud/TopHUD'
import { Minimap } from '../features/explorer/components/hud/Minimap'
import { Analyzer } from '../features/explorer/components/hud/Analyzer'
import { useGithubDiagram } from '../features/explorer/hooks/useGithubDiagram'
import { Logbook } from '../features/explorer/components/logbook/Logbook'
import { LogbookDock } from '../features/explorer/components/logbook/LogbookDock'
import { getLogbookSpreads } from '../features/explorer/components/logbook/LogbookSheets'
import { useKey } from '../hooks/useKeyboard'
import '../features/explorer/styles/explorer.css'

export default function ExplorerPage() {
  const { owner, repo } = useParams()
  const navigate = useNavigate()
  const urlQuery = owner && repo ? `${owner}/${repo}` : ''

  const { data: repos, loading } = useGithubData(urlQuery)
  const { diagram } = useGithubDiagram(urlQuery)
  const initialCached = !!urlQuery && !loading && !!repos && repos.length > 0;

  const [searchQuery, setSearchQuery] = useState(urlQuery)
  const [hasSearched, setHasSearched] = useState(!!urlQuery)
  const [sceneVisible, setSceneVisible] = useState(initialCached)
  const [isWarping, setIsWarping] = useState(false)
  const [isReturning, setIsReturning] = useState(false)
  const [selectedPart, setSelectedPart] = useState<'planet' | 'commits' | 'prs' | 'issues' | null>(null)
  const [hudSearchQuery, setHudSearchQuery] = useState('')
  const [activeRepoIdx, setActiveRepoIdx] = useState(0)
  const [hoveredPart, setHoveredPart] = useState<'planet' | 'commits' | 'prs' | 'issues' | null>(null)
  const [isLogbookOpen, setIsLogbookOpen] = useState(false)

  // Sync URL changes to local state
  useEffect(() => {
    if (urlQuery && urlQuery !== searchQuery) {
      setSearchQuery(urlQuery)
      setHasSearched(true)
    } else if (!urlQuery && hasSearched) {
      // User pressed back to go to /explorer
      setSceneVisible(false)
      setHasSearched(false)
      setSearchQuery('')
      setIsReturning(false)
      setSelectedPart(null)
      setActiveRepoIdx(0)
    }
  }, [urlQuery, searchQuery, hasSearched])

  useKey('l', () => setIsLogbookOpen(true), !isLogbookOpen && sceneVisible && !isReturning)
  useKey('L', () => setIsLogbookOpen(true), !isLogbookOpen && sceneVisible && !isReturning)

  const handleSearch = (query: string) => {
    const [o, r] = query.split('/')
    if (o && r) {
      setSceneVisible(false)
      setIsWarping(true)
      navigate(`/explorer/${o}/${r}`)
    }
  }

  // It's search mode if the user hasn't searched yet, or if we are currently loading the results
  const searchComplete = hasSearched && !loading

  return (
    <div className="w-screen h-screen relative bg-[#0a0b14] overflow-hidden">
      {/* 스캐너 툴팁 UI 렌더링 (최상위 HUD 레이어) */}
      <ScannerTooltip hoveredPart={hoveredPart} />

      <RepoExplorerOverlay
        initialHidden={initialCached}
        externalSearchQuery={searchQuery}
        onSearch={handleSearch}
        isSearching={loading}
        searchComplete={searchComplete}
        onReveal={() => {
          setSceneVisible(true);
          setIsWarping(false);
        }}
        isReturning={isReturning}
        onReturnComplete={() => {
          setSceneVisible(false);
          setHasSearched(false);
          setSearchQuery('');
          setIsReturning(false);
          setSelectedPart(null);
          setActiveRepoIdx(0);
          navigate('/explorer');
        }}
      />

      {/* R3F Scene */}
      <GithubSpaceScene
        repos={repos}
        activeRepoIdx={activeRepoIdx}
        isSearchMode={!sceneVisible}
        isSceneVisible={sceneVisible}
        isWarping={isWarping}
        selectedPart={selectedPart}
        onSelectPart={setSelectedPart}
        onHoverPart={setHoveredPart}
      />

      {/* HUD Elements */}
      {sceneVisible && !isReturning && repos && repos.length > 0 && (
        <>
          <TopHUD
            repo={repos[activeRepoIdx] || repos[0]}
            repos={repos}
            activeIdx={activeRepoIdx}
            onWarp={setActiveRepoIdx}
            selectedPart={selectedPart}
            searchQuery={hudSearchQuery}
            onSearchChange={setHudSearchQuery}
            onExecuteSearch={(q) => {
              handleSearch(q);
              setHudSearchQuery('');
            }}
            onReturn={() => {
              setIsReturning(true);
              setSelectedPart(null);
            }}
            isWarping={isWarping}
          />

          <Minimap
            repos={repos}
            activeIdx={activeRepoIdx}
            onWarp={setActiveRepoIdx}
            onSelectPart={setSelectedPart}
            selectedPart={selectedPart}
            onHoverPart={setHoveredPart}
          />

          <Analyzer
            repo={repos[activeRepoIdx] || repos[0]}
            selectedPart={selectedPart}
          />
        </>
      )}

      {/* Planet Card */}
      {sceneVisible && !isReturning && repos && repos.length > 0 && (
        <PlanetCard
          repo={repos[activeRepoIdx] || repos[0]}
          selectedPart={selectedPart}
          onSelectPart={setSelectedPart}
        />
      )}

      {/* Logbook Dock and Modal */}
      {sceneVisible && !isReturning && (
        <>
          <LogbookDock onOpenLogbook={() => setIsLogbookOpen(true)} />
          <Logbook
            open={isLogbookOpen}
            onClose={() => setIsLogbookOpen(false)}
            spreads={getLogbookSpreads(diagram)}
          />
        </>
      )}

    </div>
  )
}
