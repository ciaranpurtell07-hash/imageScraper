'use client';

import { useState } from 'react';
import { Search, Play, Check, ImageIcon, Loader2, Download, Settings, Image as LucideImage, X } from 'lucide-react';
import styles from './page.module.css';
import { AESTHETIC_CATEGORIES } from '../lib/constants';

export default function Home() {
  const [query, setQuery] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mode, setMode] = useState<'auto' | 'manual'>('manual');
  const [images, setImages] = useState<any[]>([]);
  const [manualSelectedImageIds, setManualSelectedImageIds] = useState<Set<string>>(new Set());
  
  const selectedImageIds = mode === 'auto'
    ? new Set(images.slice(0, 15).map(img => img.id))
    : manualSelectedImageIds;
  
  const [isSearching, setIsSearching] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [aspectRatio, setAspectRatio] = useState('4:3');
  const [resolution, setResolution] = useState({ width: 1200, height: 900 });
  const [duration, setDuration] = useState(0.5);
  const [iterations, setIterations] = useState<number | string>(1);
  
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setShowSuggestions(e.target.value.length > 0);
  };

  const addTag = (tag: string) => {
    const newTag = tag.trim().toLowerCase();
    if (newTag && !tags.includes(newTag)) {
      setTags([...tags, newTag]);
    }
    setQuery('');
    setShowSuggestions(false);
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (query.trim()) {
        addTag(query);
      } else if (tags.length > 0) {
        handleSearch();
      }
    } else if (e.key === 'Backspace' && !query && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    let searchTags = [...tags];
    if (query.trim()) {
      const newTag = query.trim().toLowerCase();
      if (!searchTags.includes(newTag)) {
         searchTags.push(newTag);
      }
      setTags(searchTags);
      setQuery('');
      setShowSuggestions(false);
    }
    
    if (searchTags.length === 0) return;
    const combinedQuery = searchTags.join(' ');
    
    setIsSearching(true);
    setImages([]);
    setVideoUrl(null);
    setManualSelectedImageIds(new Set());
    
    try {
      const res = await fetch('/api/search-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: combinedQuery, count: 30 })
      });
      const data = await res.json();
      if (data.images) {
        setImages(data.images);
      } else {
        alert(data.error || 'Failed to search images');
      }
    } catch (err) {
      console.error(err);
      alert('Error searching Unsplash.');
    } finally {
      setIsSearching(false);
    }
  };

  const toggleSelection = (id: string) => {
    if (mode === 'auto') return; // Selection is locked in auto mode
    const newSet = new Set(manualSelectedImageIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setManualSelectedImageIds(newSet);
  };

  const handleRatioChange = (ratio: string) => {
    setAspectRatio(ratio);
    if (ratio === '1:1') setResolution({ width: 1080, height: 1080 });
    if (ratio === '4:3') setResolution({ width: 1200, height: 900 });
    if (ratio === '16:9') setResolution({ width: 1920, height: 1080 });
    if (ratio === '9:16') setResolution({ width: 1080, height: 1920 });
  };

  const handleGenerate = async () => {
    if (selectedImageIds.size < 2) return alert('Select at least 2 images to generate a video.');
    
    setIsGenerating(true);
    setVideoUrl(null);
    
    const selectedImages = images.filter(img => selectedImageIds.has(img.id));
    
    try {
      const res = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: selectedImages,
          durationPerImage: duration,
          resolution,
          iterations: typeof iterations === 'number' ? iterations : 1
        })
      });
      
      if (!res.ok) {
        throw new Error('Generation failed');
      }
      
      // Load video as a blob for playback
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      
      // Auto-jump to the top to see the video
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      alert('Failed to generate video. Do you have FFmpeg running locally or ffmpeg-static installed perfectly?');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className={styles.layout}>
      {/* SIDEBAR CONFIGURATION */}
      <aside className={styles.sidebar}>
        <div>
          <h2 className={styles.headerTitle}>
            <span className="heading-gradient">Chromatic</span> <br/>
            <span className="heading-accent">Curator.</span>
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Aesthetic Video Generator</p>
        </div>

        <div className={styles.settingsPanel}>
          <div className={styles.settingGroup}>
            <span className={styles.settingLabel}><Settings size={14} style={{display:'inline', marginRight: 6, verticalAlign: 'text-bottom'}}/> Sequence Parameters</span>
            <span style={{ fontSize: '12px', color: '#666', marginBottom: 6 }}>Aspect Ratio</span>
            <div className={styles.ratioGrid}>
              {['1:1', '4:3', '16:9', '9:16'].map(r => (
                <div 
                  key={r} 
                  className={`${styles.ratioCard} ${aspectRatio === r ? styles.active : ''}`}
                  onClick={() => handleRatioChange(r)}
                >
                  {r}
                </div>
              ))}
            </div>
          </div>

          <div className={styles.settingGroup} style={{ marginTop: 12 }}>
            <span style={{ fontSize: '12px', color: '#666' }}>Image Duration (Seconds)</span>
            <input 
              type="number" 
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              step="0.1"
              min="0.1"
              max="5"
            />
          </div>
          
          <div className={styles.settingGroup} style={{ marginTop: 12 }}>
            <span style={{ fontSize: '12px', color: '#666' }}>Video Loops (Iterations)</span>
            <input 
              type="number" 
              value={iterations}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '') {
                  setIterations('');
                  return;
                }
                const num = parseInt(val);
                if (!isNaN(num)) {
                  setIterations(Math.min(100, Math.max(1, num)));
                }
              }}
              min="1"
              max="100"
            />
          </div>
          
          <div className={styles.settingGroup} style={{ marginTop: 12 }}>
            <span style={{ fontSize: '12px', color: '#666' }}>Resolution (Calculated)</span>
            <input 
              type="text" 
              value={`${resolution.width} x ${resolution.height}`}
              disabled
              style={{ opacity: 0.5 }}
            />
          </div>
        </div>

        <button 
          className={styles.generateBtn}
          onClick={handleGenerate}
          disabled={isGenerating || selectedImageIds.size < 2}
        >
          {isGenerating ? (
            <><Loader2 className="animate-spin" /> PRERENDERING...</>
          ) : (
            <><Play size={18} fill="currentColor" /> GENERATE MOODBOARD</>
          )}
        </button>
      </aside>

      {/* MAIN CONTENT WORKSPACE */}
      <main className={styles.main}>
        {/* SEARCH AND CONTROLS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h1 className="heading-gradient" style={{ fontSize: '3rem', margin: 0, lineHeight: 1 }}>
            Visualize Atmosphere.
          </h1>
          
          <div className={styles.searchContainer}>
            <form onSubmit={handleSearch} className={styles.searchForm}>
              <div className={`${styles.searchInputWrapper} ${isSearching ? styles.disabled : ''}`}>
                <Search className={styles.searchIcon} size={20} />
                
                {tags.map(tag => (
                  <span key={tag} className={styles.tag}>
                    #{tag}
                    <button type="button" onClick={() => removeTag(tag)} className={styles.removeTagBtn}>
                      <X size={14} />
                    </button>
                  </span>
                ))}
                
                <input 
                  className={styles.tagInput}
                  placeholder={tags.length === 0 ? "Add tags like 'beach', 'car'..." : "Add another tag..."} 
                  value={query}
                  onChange={handleQueryChange}
                  onKeyDown={handleKeyDown}
                  onFocus={() => { if (query) setShowSuggestions(true); }}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  disabled={isSearching}
                />
              </div>

              {tags.length > 0 && (
                <button 
                  type="submit"
                  className={styles.searchButton}
                  disabled={isSearching}
                >
                  <Search size={18} />
                </button>
              )}
            </form>
            
            {showSuggestions && query.trim() && (
              <div className={styles.suggestionsDropdown}>
                {AESTHETIC_CATEGORIES
                  .filter(c => c.toLowerCase().startsWith(query.toLowerCase()) && !tags.includes(c))
                  .slice(0, 10)
                  .map(category => (
                    <div 
                      key={category} 
                      className={styles.suggestionItem}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        addTag(category);
                      }}
                    >
                      <Search size={14} strokeWidth={2} style={{ opacity: 0.5, marginRight: 8 }} />
                      {category}
                    </div>
                  ))
                }
              </div>
            )}
          </div>

          {images.length > 0 && (
            <div className={styles.controls}>
              <div className={styles.modeToggle}>
                <button 
                  className={mode === 'auto' ? styles.active : ''} 
                  onClick={() => setMode('auto')}
                >
                  Auto Mode
                </button>
                <button 
                  className={mode === 'manual' ? styles.active : ''} 
                  onClick={() => setMode('manual')}
                >
                  Manual Mode
                </button>
              </div>
              
              <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                Selected: <strong style={{color: 'var(--accent-green)'}}>{selectedImageIds.size}</strong> Images
              </div>
            </div>
          )}
        </div>

        {/* WORKSPACE AREA (VIDEO OR GRID) */}
        
        {videoUrl && (
          <div className={`${styles.videoSection} animate-fade`}>
            <h3 style={{ color: 'var(--accent-green)', letterSpacing: '1px', textTransform: 'uppercase', fontSize: '13px' }}>
              ✦ Rendering Complete
            </h3>
            <div className={styles.videoContainer}>
              <video 
                src={videoUrl} 
                controls 
                autoPlay 
                loop 
                className={styles.videoElement} 
              />
            </div>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: 10 }}>
              <a 
                href={videoUrl} 
                download="moodboard.mp4"
                className="btn-primary" 
                style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Download size={16} /> Download Video
              </a>
              <button className="btn-outline" onClick={() => setVideoUrl(null)}>
                Clear Player
              </button>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '40px 0' }} />
          </div>
        )}

        {!isSearching && images.length === 0 && !videoUrl && (
          <div className={styles.emptyState}>
            <LucideImage size={48} opacity={0.2} />
            <h2>Enter a theme to begin collection</h2>
            <p>Your search will return a massive repository of aesthetic photography.</p>
          </div>
        )}

        {isSearching && (
          <div className={styles.emptyState}>
            <Loader2 size={48} className="animate-spin" color="var(--accent-green)" />
            <h2>Querying Unsplash Servers...</h2>
          </div>
        )}

        {!isSearching && images.length > 0 && (
          <div className={`${styles.grid} animate-fade`}>
            {images.map(img => {
              const isSelected = selectedImageIds.has(img.id);
              return (
                <div 
                  key={img.id} 
                  className={`${styles.imageCard} ${isSelected ? styles.selected : ''}`}
                  onClick={() => toggleSelection(img.id)}
                >
                  {isSelected && (
                    <div className={styles.checkmark}>
                      <Check size={14} strokeWidth={4} />
                    </div>
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={`By ${img.author}`} loading="lazy" />
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
