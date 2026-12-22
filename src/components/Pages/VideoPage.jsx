import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import styles from "./styles/VideoPage.module.css";
import videoPageImage from "../../assets/images/videoPage.jpg";
import thumbnailQueenOfSpades from "../../assets/images/TheQueenOfSpades.jpg";
import thumbnailPrayer from "../../assets/images/Prayer.jpg";
import thumbnailLittleWitch from "../../assets/images/TheLittleWitch.jpg";
import thumbnailChaiki from "../../assets/images/Chaiki.jpg";
import { useLanguage, translations } from "../../context/LanguageContext";

const SLIDE_HEIGHT_DESKTOP = 360;
const SLIDE_HEIGHT_TABLET = 300;
const SLIDE_HEIGHT_MOBILE = 270;
const WHEEL_THRESHOLD = 48;
const WHEEL_GESTURE_GAP_MS = 180;
const WHEEL_IDLE_MS = 140;
const NAV_LOCK_MS = 420;
const SWIPE_THRESHOLD = 48;

const normalizeWheelDelta = (e) => {
  if (e.deltaMode === 1) return e.deltaY * 16;
  if (e.deltaMode === 2) return e.deltaY * window.innerHeight;
  return e.deltaY;
};

const useSlideHeight = () => {
  const [slideHeight, setSlideHeight] = useState(SLIDE_HEIGHT_DESKTOP);

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      if (w <= 576) setSlideHeight(SLIDE_HEIGHT_MOBILE);
      else if (w <= 768) setSlideHeight(SLIDE_HEIGHT_TABLET);
      else setSlideHeight(SLIDE_HEIGHT_DESKTOP);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return slideHeight;
};

const VideoPage = () => {
  const { language } = useLanguage();
  const t = translations[language].videoPage;
  const slideHeight = useSlideHeight();
  const wrapperRef = useRef(null);
  const viewportRef = useRef(null);
  const containerRef = useRef(null);
  const dragStartY = useRef(0);
  const isDragging = useRef(false);
  const swipeHandled = useRef(false);
  const isPointerDown = useRef(false);
  const lockedRef = useRef(false);
  const lockTimerRef = useRef(null);
  const selectedIndexRef = useRef(1);
  const wheelAccumRef = useRef(0);
  const lastWheelTsRef = useRef(0);
  const wheelIdleTimerRef = useRef(null);
  const wheelLockedUntilIdleRef = useRef(false);

  const videos = [
    {
      href: "https://youtu.be/yzuiKpUkAjA",
      title: t.queenOfSpades,
      thumbnail: thumbnailQueenOfSpades,
    },
    {
      href: "https://youtu.be/amyG_FqsvQE",
      title: t.prayer,
      thumbnail: thumbnailPrayer,
    },
    {
      href: "https://youtu.be/2jkXkHB8DbA",
      title: t.littleWitch,
      thumbnail: thumbnailLittleWitch,
      thumbnailClass: "thumbnailLittleWitch",
    },
    {
      href: "https://vkvideo.ru/video-236508001_456239027",
      title: t.seagulls,
      thumbnail: thumbnailChaiki,
    },
  ];

  const [selectedIndex, setSelectedIndex] = useState(
    Math.floor(videos.length / 2),
  );
  const [offsetY, setOffsetY] = useState(0);

  selectedIndexRef.current = selectedIndex;

  const goToIndex = useCallback(
    (index, { force = false } = {}) => {
      const next = Math.max(0, Math.min(videos.length - 1, index));
      if (next === selectedIndexRef.current) return false;
      if (!force && lockedRef.current) return false;
      lockedRef.current = true;
      selectedIndexRef.current = next;
      setSelectedIndex(next);
      window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = window.setTimeout(() => {
        lockedRef.current = false;
      }, NAV_LOCK_MS);
      return true;
    },
    [videos.length],
  );

  const scrollPrev = useCallback(() => {
    goToIndex(selectedIndexRef.current - 1, { force: true });
  }, [goToIndex]);

  const scrollNext = useCallback(() => {
    goToIndex(selectedIndexRef.current + 1, { force: true });
  }, [goToIndex]);

  const updateOffset = useCallback(() => {
    const viewport = viewportRef.current;
    const slide = containerRef.current?.children?.[selectedIndex];
    if (!viewport || !slide) return;
    setOffsetY(
      viewport.clientHeight / 2 - (slide.offsetTop + slide.offsetHeight / 2),
    );
  }, [selectedIndex]);

  useLayoutEffect(() => {
    updateOffset();
  }, [updateOffset, slideHeight]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(updateOffset);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [updateOffset]);

  const handleWheel = useCallback(
    (e) => {
      if (!wrapperRef.current?.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();

      const now = Date.now();
      if (now - lastWheelTsRef.current > WHEEL_GESTURE_GAP_MS) {
        wheelAccumRef.current = 0;
        wheelLockedUntilIdleRef.current = false;
      }
      lastWheelTsRef.current = now;

      window.clearTimeout(wheelIdleTimerRef.current);
      wheelIdleTimerRef.current = window.setTimeout(() => {
        wheelAccumRef.current = 0;
        wheelLockedUntilIdleRef.current = false;
      }, WHEEL_IDLE_MS);

      if (wheelLockedUntilIdleRef.current || lockedRef.current) return;

      wheelAccumRef.current += normalizeWheelDelta(e);
      if (Math.abs(wheelAccumRef.current) < WHEEL_THRESHOLD) return;

      const direction = wheelAccumRef.current > 0 ? 1 : -1;
      wheelAccumRef.current = 0;
      wheelLockedUntilIdleRef.current = true;
      goToIndex(selectedIndexRef.current + direction);
    },
    [goToIndex],
  );

  useEffect(() => {
    document.addEventListener("wheel", handleWheel, {
      passive: false,
      capture: true,
    });
    return () => {
      document.removeEventListener("wheel", handleWheel, { capture: true });
      window.clearTimeout(wheelIdleTimerRef.current);
      window.clearTimeout(lockTimerRef.current);
    };
  }, [handleWheel]);

  const handlePointerDown = useCallback((e) => {
    dragStartY.current = e.clientY;
    isDragging.current = false;
    swipeHandled.current = false;
    isPointerDown.current = true;
  }, []);

  const handlePointerUp = useCallback((e, videoHref) => {
    isPointerDown.current = false;
    if (isDragging.current || swipeHandled.current) return;
    const dy = e.clientY - dragStartY.current;
    if (Math.abs(dy) > 15) return;
    window.open(videoHref, "_blank", "noopener,noreferrer");
  }, []);

  const handlePointerMove = useCallback(
    (e) => {
      if (!isPointerDown.current || swipeHandled.current) return;
      const dy = e.clientY - dragStartY.current;
      if (Math.abs(dy) > SWIPE_THRESHOLD) {
        isDragging.current = true;
        swipeHandled.current = true;
        if (dy > 0) scrollPrev();
        else scrollNext();
      }
    },
    [scrollPrev, scrollNext],
  );

  useEffect(() => {
    const handleGlobalPointerUp = () => {
      isPointerDown.current = false;
    };
    document.addEventListener("pointerup", handleGlobalPointerUp);
    return () =>
      document.removeEventListener("pointerup", handleGlobalPointerUp);
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const preventTouch = (e) => e.preventDefault();
    el.addEventListener("touchmove", preventTouch, { passive: false });
    return () => el.removeEventListener("touchmove", preventTouch);
  }, []);

  const getSlideStyle = useCallback(
    (index) => {
      const distance = Math.abs(index - selectedIndex);
      if (distance === 0) return { opacity: 1, transform: "scale(1)" };
      if (distance === 1) return { opacity: 0.5, transform: "scale(0.92)" };
      return { opacity: 0.2, transform: "scale(0.85)" };
    },
    [selectedIndex],
  );

  const containerTransform = `translateY(${offsetY}px)`;

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div ref={wrapperRef} className={styles.carouselWrapper}>
          <button
            type="button"
            className={styles.carouselBtn}
            onClick={scrollPrev}
            disabled={selectedIndex === 0}
            aria-label={t.prevVideo}
          >
            ▲
          </button>
          <div
            ref={viewportRef}
            className={styles.carouselViewport}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
          >
            <div
              ref={containerRef}
              className={styles.carouselContainer}
              style={{ transform: containerTransform }}
            >
              {videos.map((video, index) => (
                <div
                  key={video.href}
                  className={`${styles.carouselSlide}${
                    index === selectedIndex
                      ? ` ${styles.carouselSlideActive}`
                      : ""
                  }`}
                  style={{
                    ...getSlideStyle(index),
                    height: slideHeight,
                  }}
                  onPointerUp={(e) => handlePointerUp(e, video.href)}
                >
                  <div className={styles.videoCard}>
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      className={
                        video.thumbnailClass
                          ? styles[video.thumbnailClass]
                          : undefined
                      }
                    />
                    <div className={styles.videoTitle}>{video.title}</div>
                    <div className={styles.videoLink}>{t.watch}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            className={styles.carouselBtn}
            onClick={scrollNext}
            disabled={selectedIndex === videos.length - 1}
            aria-label={t.nextVideo}
          >
            ▼
          </button>
          <div className={styles.carouselDots} role="tablist">
            {videos.map((video, index) => (
              <button
                key={video.href}
                type="button"
                className={`${styles.carouselDot}${
                  index === selectedIndex ? ` ${styles.carouselDotActive}` : ""
                }`}
                onClick={() => goToIndex(index, { force: true })}
                aria-label={video.title}
                aria-current={index === selectedIndex ? "true" : undefined}
              />
            ))}
          </div>
        </div>
      </div>
      <img
        src={videoPageImage}
        alt={translations[language].alt}
        className={styles.image}
      />
    </div>
  );
};

export default VideoPage;
