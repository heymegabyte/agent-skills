# Publish isolated Git task claims

The claim helper trusts commit subjects, commits unrelated staged work and reports ownership after a failed commit. Its failed push path resets the caller's branch and index. Publish only a verified claim against the current upstream tip and preserve local work when publication fails.
