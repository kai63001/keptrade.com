import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPostBySlug, getAllPosts } from '@/lib/blog/posts';
import Link from 'next/link';
import { Calendar, Clock, ArrowLeft, Tag } from 'lucide-react';

interface BlogPostPageProps {
  params: Promise<{
    slug: string;
    locale: string;
  }>;
}

export async function generateStaticParams() {
  const posts = getAllPosts();
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return {
      title: 'Post Not Found',
    };
  }

  return {
    title: `${post.title} | Keptrade Blog`,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: 'article',
      publishedTime: post.publishedAt,
      authors: [post.author],
      tags: post.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
    },
    keywords: post.tags.join(', '),
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  // Convert markdown-like content to HTML (simplified version)
  // In production, you'd use a proper markdown parser like react-markdown or marked
  const htmlContent = post.content
    .split('\n')
    .map((line) => {
      // Headers
      if (line.startsWith('# ')) return `<h1 class="text-4xl font-bold mb-6 mt-8">${line.slice(2)}</h1>`;
      if (line.startsWith('## ')) return `<h2 class="text-3xl font-bold mb-4 mt-8">${line.slice(3)}</h2>`;
      if (line.startsWith('### ')) return `<h3 class="text-2xl font-bold mb-3 mt-6">${line.slice(4)}</h3>`;
      if (line.startsWith('#### ')) return `<h4 class="text-xl font-bold mb-2 mt-4">${line.slice(5)}</h4>`;
      
      // Lists
      if (line.startsWith('- ')) return `<li class="ml-6 mb-2">${line.slice(2)}</li>`;
      
      // Bold and emphasis
      line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      line = line.replace(/\*(.*?)\*/g, '<em>$1</em>');
      
      // Links
      line = line.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="text-primary hover:underline">$1</a>');
      
      // Empty lines
      if (line.trim() === '') return '<br />';
      
      // Regular paragraphs
      if (!line.startsWith('<')) return `<p class="mb-4 leading-relaxed">${line}</p>`;
      
      return line;
    })
    .join('\n');

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="bg-muted/50 border-b">
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-4xl">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Blog
          </Link>
          
          <div className="mb-6">
            <span className="text-sm font-semibold text-primary">{post.category}</span>
          </div>
          
          <h1 className="text-3xl md:text-5xl font-bold mb-6">
            {post.title}
          </h1>
          
          <p className="text-xl text-muted-foreground mb-6">
            {post.description}
          </p>
          
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {new Date(post.publishedAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              {post.readingTime} min read
            </span>
            <span>By {post.author}</span>
          </div>
          
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-6">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-secondary"
                >
                  <Tag className="w-3 h-3" />
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <article className="container mx-auto px-4 py-12 max-w-4xl">
        <div
          className="prose prose-lg dark:prose-invert max-w-none
            prose-headings:font-bold
            prose-h1:text-4xl prose-h1:mb-6 prose-h1:mt-8
            prose-h2:text-3xl prose-h2:mb-4 prose-h2:mt-8
            prose-h3:text-2xl prose-h3:mb-3 prose-h3:mt-6
            prose-p:mb-4 prose-p:leading-relaxed
            prose-li:mb-2
            prose-a:text-primary prose-a:no-underline hover:prose-a:underline
            prose-strong:font-bold
            prose-blockquote:border-l-4 prose-blockquote:border-primary prose-blockquote:pl-4 prose-blockquote:italic
            prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded
            prose-pre:bg-muted prose-pre:p-4 prose-pre:rounded-lg"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
      </article>

      {/* CTA Section */}
      <div className="border-t bg-muted/30">
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          <div className="bg-primary text-primary-foreground rounded-lg p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold mb-4">
              Ready to Start Your Trading Journal?
            </h2>
            <p className="text-lg mb-6 opacity-90">
              Track your trades, analyze your performance, and build consistent profitability with Keptrade.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/sign-up"
                className="inline-block bg-background text-foreground px-8 py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity"
              >
                Start Free Today →
              </Link>
              <Link
                href="/blog"
                className="inline-block border-2 border-primary-foreground/20 px-8 py-3 rounded-lg font-semibold hover:bg-primary-foreground/10 transition-colors"
              >
                Read More Articles
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Related Articles */}
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        <h2 className="text-3xl font-bold mb-8">Related Articles</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {getAllPosts()
            .filter((p) => p.slug !== post.slug && p.category === post.category)
            .slice(0, 3)
            .map((relatedPost) => (
              <Link
                key={relatedPost.slug}
                href={`/blog/${relatedPost.slug}`}
                className="group block"
              >
                <article className="border rounded-lg overflow-hidden hover:shadow-lg transition-shadow h-full">
                  <div className="aspect-video bg-muted" />
                  <div className="p-4">
                    <h3 className="font-bold mb-2 group-hover:text-primary transition-colors line-clamp-2">
                      {relatedPost.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {relatedPost.description}
                    </p>
                  </div>
                </article>
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}
