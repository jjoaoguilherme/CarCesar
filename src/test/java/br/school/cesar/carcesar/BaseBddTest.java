package br.school.cesar.carcesar;

import org.junit.platform.suite.api.*;

@Suite
@IncludeEngines("cucumber")
@SelectClasspathResource("features")
@ConfigurationParameter(key = "cucumber.glue", value = "br.school.cesar.carcesar.bdd")
@ConfigurationParameter(key = "cucumber.plugin", value = "pretty,html:target/cucumber.html")
class BaseBddTest {}
