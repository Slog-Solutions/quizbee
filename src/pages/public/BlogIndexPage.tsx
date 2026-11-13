import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { ARTICLES_DATA } from '../../data/mockData';
import { Search, ArrowRight, Clock, BookOpen } from 'lucide-react';

export const BlogIndexPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const filtered = ARTICLES_DATA.filter((art) => {
    const matchesSearch =
      art.title.toLowerCase().includes(search.toLowerCase()) ||
      art.summary.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'all' || art.category === category;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-12 py-12">
        <section className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            L&D Insights & Research
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight">
            The Quizbee Learning Blog
          </h1>
          <p className="text-sm sm:text-base text-[#756873] max-w-xl mx-auto">
            Practical strategies on microlearning retention, AI authoring workflows, and corporate compliance culture.
          </p>

          {/* Search bar */}
          <div className="max-w-md mx-auto relative pt-4">
            <Search className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 mt-2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search articles by keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-full bg-white border border-[#E8DDE4] text-xs font-semibold text-[#21151E] focus:outline-none focus:border-[#FF319F] shadow-xs"
            />
          </div>
        </section>

        {/* Category Chips */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-2 text-xs">
            {['all', 'Thought Leadership', 'Product Guide', 'Security & Compliance'].map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-4 py-1.5 rounded-full font-bold transition-all capitalize cursor-pointer ${
                  category === c
                    ? 'bg-[#3D172D] text-white shadow-xs'
                    : 'bg-white text-[#756873] border border-[#E8DDE4] hover:bg-[#F5EFF2]'
                }`}
              >
                {c === 'all' ? 'All Categories' : c}
              </button>
            ))}
          </div>
        </section>

        {/* Article Cards Grid */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filtered.map((art) => (
              <Link
                key={art.slug}
                to={`/resources/blog/${art.slug}`}
                className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs hover:shadow-xl hover:border-[#FF319F] transition-all flex flex-col justify-between overflow-hidden group"
              >
                <div className="h-44 overflow-hidden relative bg-[#3D172D]">
                  <img
                    src={art.coverImage}
                    alt={art.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white/95 text-[#3D172D] shadow-xs">
                      {art.category}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-[#3D172D] group-hover:text-[#FF319F] transition-colors leading-snug">
                      {art.title}
                    </h2>
                    <p className="text-xs text-[#756873] mt-2 line-clamp-3 leading-relaxed">
                      {art.summary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#F5EFF2] flex items-center justify-between text-[11px] text-[#756873]">
                    <div className="flex items-center gap-2">
                      <img src={art.author.avatar} alt="" className="w-5 h-5 rounded-full object-cover" />
                      <span>{art.author.name}</span>
                    </div>
                    <span>{art.readTime}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

