'use client';

import React, { useEffect } from 'react';

export function MotionObserver() {
  useEffect(() => {
    const reveal = (node: Element, observer?: IntersectionObserver) => {
      node.classList.add('is-visible');
      observer?.unobserve(node);
    };

    const checkAll = (observer?: IntersectionObserver) => {
      document
        .querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)')
        .forEach((node) => {
          if (node.getBoundingClientRect().top < window.innerHeight - 32) {
            reveal(node, observer);
          }
        });
    };

    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));

    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((node) => reveal(node));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) reveal(entry.target, observer);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
    );

    const observe = (node: HTMLElement) => {
      if (node.dataset.observed) return;
      node.dataset.observed = 'true';
      observer.observe(node);
    };

    nodes.forEach(observe);
    checkAll(observer);

    const onScroll = () => checkAll(observer);
    window.addEventListener('scroll', onScroll, { passive: true });

    const mutations = new MutationObserver(() => {
      document
        .querySelectorAll<HTMLElement>('[data-reveal]:not([data-observed])')
        .forEach(observe);
      checkAll(observer);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  return null;
}
