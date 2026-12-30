SANJARI — ACADEMIC ELEGANCE | GITHUB PAGES | CONNECTED EDITION — RESEARCH TEAM PROFILE LINKS

BEFORE UPLOADING:
All ten public Google Sheets CSV links are configured and were successfully
retrieved when this package was prepared. Replace example/test entries with
your actual academic information before sharing the website publicly.
Do not share or publish private contact information. Check profile information,
positions, publication entries, citation values, team entries and postal address.

ADDITIONAL GOOGLE SHEETS TABS
1. Research_Team: Name | Project_Title | Level | Status | Year | Link
   Level: PhD, Undergraduate, Postdoc (other levels also supported).
   Status: Ongoing or Alumni. Enter year as a year or a year range.
   Optional Link: paste the full researcher profile URL as plain text. The
  researcher name itself is clickable; blank or invalid links leave the name plain.
2. Research_Impact: Field | Value
   Citations; h-index; i10-index; As_of (optional date).
3. Contact: Field | Value
   Email; Phone; Postal_Address.
   For phone values starting +, set the Value cell to Plain text.
   Use line breaks within the postal address cell.


PUBLICATION BIBLIOGRAPHY
- Use the existing article column: Journal, Book, Book Chapter, Conference,
  Public-facing articles. Categories are displayed in the supplied PDF's order:
  Journal articles and reviews [J], Books [B], Book chapters [H],
  Conference proceedings [C], Public-facing articles [D].
  Editorials [E] and Other publications [O] appear only if corresponding records exist.
- The numbers are assigned within each category, newest year first, preserving sheet
  row order for ties. Search and filters retain the numbers from the complete list.
- Existing columns: Year, Title, Authors, Journal, DOI, article.
  Journal is the source/venue field (journal, publisher, conference, news outlet).
  Enter authors in their desired citation name/initial format. Titles are quoted,
  except book titles in italics. DOIs display in full as clickable references.
- Optional columns for more detailed referencing: Volume, Issue, Pages,
  Article_Number, Publisher, Book_Title, Conference_Title, Edition, Notes,
  PDF_Link, Abstract. Missing details are omitted rather than invented.
- No application-specific highlighting or application headers from the PDF are used.
  Only the live Google Sheets records determine the bibliography.

RESEARCH AREAS
In the Profile tab, enter Research_Interests or Research_Areas in the Field column.
In Value, enter one research area per line within the same cell. Use the multiline
cell editor (e.g. double-click the cell). Repeated Research_Interests or Research_Areas
rows are also supported. The Research page displays each line as a separate item.

DEPLOY TO GITHUB PAGES
1. Extract the ZIP; upload ALL website files and folders directly to
   https://github.com/M-Sanjari/m-sanjari.github.io (Code > Add file > Upload files).
   Do not upload the ZIP itself or wrap all files in a new folder. index.html must
   be at repository root. Keep images/ and files/ as folders.
2. Commit directly to main. Existing Pages setting (main / root) deploys automatically.
3. Open https://m-sanjari.github.io/ once the GitHub deployment completes.
4. Replace example/test entries in Google Sheets with your actual public information.
5. Add profile photo to images/profile.jpg and set Profile Photo to images/profile.jpg.
   The photo and initials placeholder are circular, using a centered square crop.
   Upload project photos under images/ and enter the relative paths in Projects
   picture or Cover_Image column. When a picture path is entered but the image is not
   available, a placeholder is shown until the picture loads. Leave the picture cell blank
   if you do not want a picture area.
   Filenames are case-sensitive.

MAINTENANCE
- The Bio page now has no position line under the name; Current positions and
  Previous positions are separately listed below the biography, with no CV or
  Explore research/View publications action links.
- Research lists each research area on its own line, then the four sections
  Research projects, Research impact, Research team and Opportunities in that order.
  The research page includes direct project title links; projects.html has the full project list.
- Every project title and View project link opens its own automatically generated
  project detail page. The Projects Link column creates clickable Read more links
  on that detail page, without displaying the raw URLs or a separate link heading.
  Paste a complete public URL; valid bare web addresses and relative GitHub-hosted
  HTML pages (for example project-a.html) also work. For multiple links, enter
  one URL per line or add Link_2, Link_3, etc. Blank or invalid links are omitted.
  For stable automatic detail links, add a unique Project_ID (e.g., P001).
- In the Projects tab, use the Publications column to list references for that
  project. Enter one complete citation per line inside its cell, with optional
  blank lines between citations. Each becomes one numbered item under Publications,
  after the picture, description, project details and links. References appear in
  your sheet order, using the wording and citation format supplied. Full http(s)
  URLs (including https://doi.org/... URLs) in the references are clickable.
  A hyperlink with display text only (e.g. Link.) may lose its destination in CSV:
  paste the actual URL within the citation instead. Empty cells hide the subsection.
  The separate main Publications page remains connected to its own tab.

- Teaching uses status (Current/Previous, case-insensitive). Current teaching
  displays title, year, organisation and description; previous is a compact list.
- The Research team groups Ongoing and Alumni, then level. Research impact metrics and
  contact fields are retrieved from the linked Google Sheets tabs on page load.
- Research impact shows publication metrics only. The three former engagement categories
  were removed from both the Research overview and Research impact page.
- In Research_Team and News use the Link column for a full public web URL.
  Valid bare web addresses such as www.example.com also work; blank/placeholder links
  are omitted. Researcher names remain clickable when valid profile links exist.
  News headlines are plain text; a clickable Read more appears below each entry with
  a valid URL. Raw news URLs are not displayed. For multiple links, enter one URL per
  line or add Link_2, Link_3, etc. Multiple links are numbered, and external URLs
  open in a new tab.
  If a spreadsheet hyperlink uses custom display text, use the URL itself in the Link
  cell instead, because CSV export may only return the visible text.
- The published CSV links and field aliases are in script.js. Colours/fonts in style.css.
- Google may take a few minutes to republish; reload the webpage after updating cells.
- Opportunities and the 149-record December 2026 bibliography
  archive are static content preserved from the supplied original; verify them before
  sharing. The archive retains its dated citation figures only as historical context.
- Use public https:// links and public information. Missing profile photos fall back to initials. Specified but unavailable
  project photos show a placeholder; no image area is shown when the picture cell is blank. No Cloudflare, backend, build process or paid service required.
