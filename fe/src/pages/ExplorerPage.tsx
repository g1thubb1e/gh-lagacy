import { useState, useEffect } from 'react'
import { useAiPanel } from '../features/aiChat/hooks/useAiPanel'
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
import { useLogbookDiagram } from '../features/explorer/hooks/useLogbookData'
import { AiPanelPortal } from '../features/aiChat/components/AiPanelPortal'
import { toast } from 'sonner'
import TelescopeArrivalFade from '../features/explorer/components/TelescopeArrivalFade';

import '../features/explorer/styles/explorer.css'
import { parseGithubRepo } from '../utils/github'

export default function ExplorerPage() {
  const { owner, repo } = useParams()
  const navigate = useNavigate()
  const urlQuery = owner && repo ? `${owner}/${repo}` : ''

  const { data: repos, loading, error } = useGithubData(urlQuery)
  const { diagramReady } = useGithubDiagram(urlQuery)
  const initialCached = !!urlQuery && !loading && !error && !!repos && repos.length > 0;

  const [searchQuery, setSearchQuery] = useState(urlQuery)
  const [hasSearched, setHasSearched] = useState(!!urlQuery)
  const [sceneVisible, setSceneVisible] = useState(initialCached)
  const [isWarping, setIsWarping] = useState(false)
  const [isReturning, setIsReturning] = useState(false)
  const [selectedPart, setSelectedPart] = useState<'planet' | 'commits' | 'prs' | 'issues' | null>(null)
  const [activeRepoIdx, setActiveRepoIdx] = useState(0)
  const [hoveredPart, setHoveredPart] = useState<'planet' | 'commits' | 'prs' | 'issues' | null>(null)
  const [isLogbookOpen, setIsLogbookOpen] = useState(false)
  const { isOpen: isAiPanelOpen } = useAiPanel()

  const activeRepoUuid = repos?.[activeRepoIdx]?.parseData?.repoUuid

  const { data: diagram, isLoading: diagramLoading, isError: diagramFailed, refetch: refetchDiagram } = useLogbookDiagram(
    owner,
    repo,
    diagramReady && isLogbookOpen
  )

  // Sync URL changes to local state
  useEffect(() => {
    if (urlQuery && urlQuery !== searchQuery) {
      const wasOnSearchScreen = searchQuery === '';
      setSearchQuery(urlQuery)
      setHasSearched(true)

      // Synchronously check if the repo is already cached in sessionStorage
      let isCached = false;
      try {
        isCached = !!sessionStorage.getItem(`github-repo-cache-${urlQuery}`);
      } catch (e) {
        console.error('Session cache check error', e);
      }

      if (isCached && !wasOnSearchScreen) {
        setSceneVisible(true)
        setIsWarping(false)
      }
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

  // Handle failed repository searches (e.g. non-existent repos)
  useEffect(() => {
    if (error) {
      const errorMsg = error instanceof Error ? error.message : '존재하지 않거나 분석할 수 없는 레포지토리입니다.';
      toast.error(errorMsg);

      // Return to search screen immediately
      setSceneVisible(false);
      setHasSearched(false);
      setSearchQuery('');
      setIsWarping(false);
      setIsReturning(false);
      setSelectedPart(null);
      setActiveRepoIdx(0);
      navigate('/explorer');
    }
  }, [error, navigate]);

  const openLogbook = () => {
    setIsLogbookOpen(true)
    window.history.pushState({ logbookOpen: true }, '', '#logbook')
  }

  const closeLogbook = () => {
    setIsLogbookOpen(false)
    if (window.location.hash === '#logbook') {
      window.history.back()
    }
  }

  useEffect(() => {
    const handlePopState = () => {
      if (isLogbookOpen && window.location.hash !== '#logbook') {
        setIsLogbookOpen(false)
      }
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [isLogbookOpen])


  const handleSearch = (query: string) => {
    const parsed = parseGithubRepo(query);
    if (parsed) {
      setSceneVisible(false)
      setIsWarping(true)
      navigate(`/explorer/${parsed.owner}/${parsed.repo}`)
    }
  }

  // It's search mode if the user hasn't searched yet, or if we are currently loading the results
  const searchComplete = hasSearched && !loading

  return (
    <TelescopeArrivalFade>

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
          repos={repos || []}
          activeRepoIdx={activeRepoIdx}
          isSearchMode={!sceneVisible}
          isSceneVisible={sceneVisible}
          isWarping={isWarping}
          isPaused={isLogbookOpen}
          isAiPanelOpen={isAiPanelOpen}
          selectedPart={selectedPart}
          onSelectPart={setSelectedPart}
          onHoverPart={setHoveredPart}
        />

        {/* HUD Elements */}
        {sceneVisible && !isReturning && repos && repos.length > 0 && (
          <>
            <TopHUD
              onReturn={() => {
                setIsReturning(true);
                setSelectedPart(null);
              }}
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
            <LogbookDock onOpenLogbook={openLogbook} logbookDisabled={!diagramReady} />
            <Logbook
              open={isLogbookOpen}
              onClose={closeLogbook}
              repo={repos[activeRepoIdx] || repos[0]}
              diagram={diagram || ''}
              diagramReady={diagramReady}
              diagramLoading={diagramLoading}
              diagramFailed={diagramFailed}
              fetchDiagram={() => refetchDiagram()}
            />
          </>
        )}

        {sceneVisible && !isReturning && repos && repos.length > 0 && (
          <AiPanelPortal repoUuid={activeRepoUuid} />
        )}    </div>
    </TelescopeArrivalFade>
  )
}
