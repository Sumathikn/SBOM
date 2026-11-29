"""
SBOMGuard — SBOM Generation API Routes
Endpoints for generating, retrieving, listing, comparing, and deleting SBOMs.
"""

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, Request
from typing import Optional
import os
import subprocess
import webbrowser

from sbomguard.core.generator import SBOMGenerator
from sbomguard.core.sbom_manager import SBOMManager

router = APIRouter(prefix="/api/v1/sbom", tags=["SBOM"])

generator = SBOMGenerator()
manager = SBOMManager()


@router.post("/generate")
async def generate_sbom(
    file: UploadFile = File(...),
    format: str = Form("cyclonedx"),
    project_name: Optional[str] = Form(None),
):
    """
    Generate an SBOM from an uploaded manifest file.

    Accepts: requirements.txt (.txt), package.json (.json), pom.xml (.xml)
    Formats: cyclonedx, spdx
    """
    try:
        content = await file.read()
        content_str = content.decode("utf-8")

        result = generator.generate(
            content=content_str,
            filename=file.filename or "unknown",
            output_format=format,
            project_name=project_name,
        )

        return {
            "status": "success",
            "message": f"SBOM generated with {result['component_count']} components",
            "data": result,
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SBOM generation failed: {str(e)}")


@router.get("/list")
async def list_sboms():
    """List all generated SBOMs."""
    sboms = manager.list_all()
    return {"status": "success", "count": len(sboms), "data": sboms}


@router.get("/{sbom_id}")
async def get_sbom(sbom_id: str):
    """Retrieve a specific SBOM by its ID."""
    sbom = manager.get(sbom_id)
    if not sbom:
        raise HTTPException(status_code=404, detail=f"SBOM not found: {sbom_id}")
    return {"status": "success", "data": sbom}


@router.get("/download/{sbom_id}")
async def download_sbom(sbom_id: str):
    """Download the raw SBOM document as a JSON attachment."""
    sbom = manager.get(sbom_id)
    if not sbom:
        raise HTTPException(status_code=404, detail=f"SBOM not found: {sbom_id}")
    from fastapi.responses import JSONResponse
    doc = sbom.get("document", sbom)
    filename = f"{sbom.get('name', 'sbom')}-{sbom_id[:8]}.json"
    return JSONResponse(
        content=doc,
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.delete("/{sbom_id}")
async def delete_sbom(sbom_id: str):
    """Delete an SBOM."""
    deleted = manager.delete(sbom_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"SBOM not found: {sbom_id}")
    return {"status": "success", "message": f"SBOM {sbom_id} deleted"}


from fastapi import Request

@router.post("/compare")
async def compare_sboms(
    request: Request,
    sbom_a_id: Optional[str] = None,
    sbom_b_id: Optional[str] = None,
):
    """Compare two SBOMs and return version drift analysis."""
    a_id = sbom_a_id
    b_id = sbom_b_id

    content_type = request.headers.get("content-type", "")
    if "application/json" in content_type:
        try:
            body = await request.json()
            if isinstance(body, dict):
                a_id = body.get("sbom_a_id") or a_id
                b_id = body.get("sbom_b_id") or b_id
        except Exception:
            pass
    elif "form" in content_type:
        try:
            form = await request.form()
            a_id = form.get("sbom_a_id") or a_id
            b_id = form.get("sbom_b_id") or b_id
        except Exception:
            pass

    if not a_id or not b_id:
        raise HTTPException(status_code=400, detail="Both sbom_a_id and sbom_b_id are required.")

    try:
        diff = manager.compare(a_id, b_id)
        return {"status": "success", "data": diff}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/validate/{sbom_id}")
async def validate_sbom(sbom_id: str):
    """Validate an SBOM for completeness."""
    sbom = manager.get(sbom_id)
    if not sbom:
        raise HTTPException(status_code=404, detail=f"SBOM not found: {sbom_id}")
    report = manager.validate(sbom)
    return {"status": "success", "data": report}


@router.post("/open-browser")
async def open_in_system_browser(request: Request):
    """
    Launch chosen browser (Google Chrome, Firefox, or Safari) on the host machine
    to search for dependency manifests online. Opens only the search URL in that browser.
    """
    body = {}
    try:
        body = await request.json()
    except Exception:
        pass
    url = (body.get("url") or "https://www.google.com").strip()
    browser_choice = (body.get("browser") or "Google Chrome").strip().lower()

    bundle_map = {
        "safari": ("com.apple.Safari", "Safari"),
        "firefox": ("org.mozilla.firefox", "Firefox"),
        "chrome": ("com.google.Chrome", "Google Chrome"),
        "google chrome": ("com.google.Chrome", "Google Chrome"),
    }
    bundle_id, app_name = bundle_map.get(browser_choice, ("com.google.Chrome", "Google Chrome"))

    opened = False
    # 1. Prefer macOS bundle identifier to strictly open the requested browser
    try:
        subprocess.Popen(["open", "-b", bundle_id, url])
        opened = True
    except Exception:
        pass

    # 2. Fallback to open -a application name
    if not opened:
        try:
            subprocess.Popen(["open", "-a", app_name, url])
            opened = True
        except Exception:
            pass

    # 3. Fallback to generic webbrowser
    if not opened:
        try:
            import webbrowser
            webbrowser.open(url)
            opened = True
        except Exception:
            pass

    return {
        "status": "success",
        "message": f"Browser launched: {app_name} for {url}",
        "url": url,
        "browser": app_name,
        "bundle_id": bundle_id,
        "opened": opened,
    }


@router.post("/fetch-url")
async def fetch_manifest_from_url(request: Request):
    """
    Fetch a manifest file directly from the internet (GitHub, GitLab, package registries, etc.).
    Converts GitHub blob URLs to raw URLs automatically.
    """
    body = await request.json()
    url = (body.get("url") or "").strip()
    if not url:
        raise HTTPException(status_code=400, detail="URL is required.")

    # Automatically transform GitHub web UI URLs into raw content URLs
    # e.g., https://github.com/psf/requests/blob/main/requirements.txt -> https://raw.githubusercontent.com/psf/requests/main/requirements.txt
    if "github.com" in url and "/blob/" in url:
        url = url.replace("github.com", "raw.githubusercontent.com").replace("/blob/", "/")

    import urllib.request
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 SBOMGuard/2.0",
                "Accept": "text/plain,application/json,application/xml,text/xml,*/*",
            },
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            raw_bytes = resp.read()
            content = raw_bytes.decode("utf-8", errors="replace")
            # Extract clean filename from URL path
            path_part = url.split("?")[0].rstrip("/")
            filename = path_part.split("/")[-1] or "manifest.txt"
            return {
                "status": "success",
                "data": {
                    "filename": filename,
                    "content": content,
                    "source_url": url,
                },
            }
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Unable to fetch manifest from remote website: {str(e)}",
        )

