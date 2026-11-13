import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { ARTICLES_DATA } from '../../data/mockData';
import { ArrowLeft, Clock, Calendar, Share2, ArrowRight } from 'lucide-react';

export const BlogPostPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const article = ARTICLES_DATA.find((a) => a.slug === slug) || ARTICLES_DATA[0];

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-12 py-12">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <Link
            to="/resources/blog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#756873] hover:text-[#3D172D]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Articles</span>
          </Link>

          <div className="space-y-4">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#3D172D]">
              {article.category}
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-[#3D172D] tracking-tight leading-tight">
              {article.title}
            </h1>
            <p className="text-base text-[#756873] leading-relaxed">
              {article.summary}
            </p>

            <div className="flex items-center justify-between pt-4 border-y border-[#E8DDE4] py-3 text-xs text-[#756873]">
              <div className="flex items-center gap-3">
                <img src={article.author.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                <div>
                  <p className="font-bold text-[#3D172D]">{article.author.name}</p>
                  <p className="text-[10px] text-[#756873]">{article.author.role}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span>{article.publishedDate}</span>
                <span>•</span>
                <span>{article.readTime}</span>
              </div>
            </div>
          </div>

          <div className="h-80 rounded-3xl overflow-hidden shadow-md">
            <img src={article.coverImage} alt="" className="w-full h-full object-cover" />
          </div>

          {/* Article Body */}
          <div className="prose prose-lg max-w-none text-[#21151E] space-y-6 text-sm sm:text-base leading-relaxed">
            {article.content.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          {/* Tags */}
          <div className="pt-6 border-t border-[#E8DDE4] flex flex-wrap gap-2">
            {article.tags.map((tag) => (
              <span key={tag} className="px-3 py-1 rounded-full text-xs font-semibold bg-white border border-[#E8DDE4] text-[#756873]">
                #{tag}
              </span>
            ))}
          </div>

          {/* Author Callout Card */}
          <div className="p-6 rounded-3xl bg-white border border-[#E8DDE4] flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img src={article.author.avatar} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-[#FFC48A]" />
              <div>
                <h4 className="text-sm font-extrabold text-[#3D172D]">Written by {article.author.name}</h4>
                <p className="text-xs text-[#756873]">{article.author.role}</p>
              </div>
            </div>

            <Link
              to="/signup"
              className="px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shrink-0"
            >
              Start Free Trial →
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
};

