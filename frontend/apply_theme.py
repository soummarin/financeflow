import os
import glob

# Paths to process
frontend_dir = "/Users/mac/Desktop/prjct/ytb/personal-finance-dashboard/frontend"
tsx_files = glob.glob(f"{frontend_dir}/**/*.tsx", recursive=True)
css_files = glob.glob(f"{frontend_dir}/**/*.css", recursive=True)

# Replacements mapping
replacements = {
    "bg-white": "bg-[#fdfaf6]", # Soft off-white beige instead of stark white
    "bg-[#F8FAFC]": "bg-[#f4efe6]", # Main background warmer
    "bg-gray-": "bg-stone-",
    "text-gray-": "text-stone-",
    "border-gray-": "border-stone-",
    "ring-gray-": "ring-stone-",
    "divide-gray-": "divide-stone-",
    # Indigo to Orange/Brown accents
    "indigo-": "orange-",
    "from-indigo-": "from-orange-",
    "via-purple-": "via-amber-",
    "to-indigo-": "to-orange-",
}

for filepath in tsx_files + css_files:
    with open(filepath, 'r') as f:
        content = f.read()
        
    original = content
    for old, new in replacements.items():
        content = content.replace(old, new)
        
    if filepath.endswith('globals.css'):
        # Override CSS custom properties for dark mode as well
        content = content.replace("--background: #f8fafc;", "--background: #f4efe6;")
        content = content.replace("--foreground: #1e293b;", "--foreground: #442a20;")
        content = content.replace("--background: #0f172a;", "--background: #2a2421;")
        content = content.replace("--foreground: #f8fafc;", "--foreground: #fdfaf6;")
        
    if original != content:
        with open(filepath, 'w') as f:
            f.write(content)
        print(f"Updated {filepath}")

print("Theme migration complete!")
